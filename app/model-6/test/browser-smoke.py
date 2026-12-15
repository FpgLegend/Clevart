"""Offline Model 6 UI regressions. Install Playwright only for this development check."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def orders_input(page, payload):
    page.locator("#cv5-order-file").set_input_files({
        "name": "order.json", "mimeType": "application/json",
        "buffer": json.dumps(payload).encode("utf-8")
    })


def test_browser(browser):
    page = browser.new_page(viewport={"width": 1366, "height": 950}, accept_downloads=True)
    errors = []
    requests = []
    checks = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url) if request.url.startswith(("http:", "https:")) else None)
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto((ROOT / "index.html").as_uri())
    expect(page).to_have_title("Clevart · Model 6")
    app = "window.ClevartModel6"
    map_id = page.evaluate(f"{app}.getDatasetInfo().mapId")
    assert page.evaluate(f"{app}.getDatasetInfo().appVersion") == "6.0.0"
    products = page.locator(".cv-product-name")
    expect(products).to_have_count(20)
    page.locator("#cv5-category").select_option("fruit")
    expect(products).to_have_text(["Bananas", "Red apples", "Oranges"])
    page.locator("#cv5-category").select_option("all")
    page.locator("#cv5-food-options summary").click()
    page.locator("#cv5-allergens input[value='wheat']").check()
    expect(products).to_have_count(13)
    assert {"Pasta", "Rolled oats", "Facial tissues"}.isdisjoint(products.all_text_contents())
    page.locator("#cv5-diet").select_option("vegan")
    expect(products).to_have_count(8)
    page.get_by_role("button", name="Clear food filters").click()
    expect(products).to_have_count(20)
    checks.append("Category, vegan and allergen filters; uncertain wheat label excluded")

    page.locator("#cv5-sample").click()
    shopper_list = page.evaluate(f"{app}.getState().items.map(item => [item.product.id, item.quantity])")
    with page.expect_download() as saved:
        page.get_by_role("button", name="Download order JSON").click()
    order = json.loads(saved.value.path().read_text())
    assert [(line["sku"], line["quantity"]) for line in order["items"]] == [tuple(row) for row in shopper_list]
    page.get_by_role("button", name="Open in driver view").click()
    expect(page.get_by_role("heading", name="Pick a delivery order")).to_be_visible()
    expect(page.get_by_role("heading", name="Find groceries")).not_to_be_visible()
    assert page.locator("#cv5-order-id").inner_text().startswith("CV-")
    expect(page.locator("#cv5-order-progress")).to_have_text("0 / 4 units picked")
    orders_input(page, {**order, "mapId": "wrong-map"})
    expect(page.locator("#cv5-driver-notice")).to_have_text("This order belongs to a different store map.")
    expect(page.locator("#cv5-order-progress")).to_have_text("0 / 4 units picked")
    order = {**order, "orderId": "IMPORTED-1", "items": [{"sku":"outside-map","quantity":2}]}
    orders_input(page, order)
    expect(page.locator("#cv5-order-state")).to_have_text("Unmatched items")
    expect(page.locator("#cv5-start-picking")).to_be_disabled()
    orders_input(page, {**order,"orderId":"IMPORTED-2","items":[{"sku":"bananas","quantity":2},{"sku":"rice","quantity":1}]})
    expect(page.locator("#cv5-order-id")).to_have_text("IMPORTED-2")
    page.evaluate(f"{app}.useScriptedPositionFeed('A')")
    page.locator("#cv5-start-picking").click()
    page.get_by_role("button",name="Picked up · Bananas",exact=True).click()
    expect(page.locator("#cv5-order-progress")).to_have_text("2 / 3 units picked")
    page.get_by_role("button",name="Mark unavailable · Basmati rice",exact=True).click()
    expect(page.locator("#cv5-order-state")).to_have_text("Review unavailable items")
    page.get_by_role("button",name="Put back on route · Basmati rice",exact=True).click()
    page.evaluate(f"{app}.setScriptedZone('B')")
    page.get_by_role("button",name="Picked up · Basmati rice",exact=True).click(timeout=5000)
    expect(page.locator("#cv5-order-state")).to_have_text("Ready for handoff")
    checks.append("Customer order export and local handoff; wrong map and unmatched SKU handling; driver pick, unavailable and resume")

    page.get_by_role("button", name="Simulator", exact=True).click()
    page.locator("#cv5-sim-scenario").select_option("scripted")
    page.get_by_role("button",name="Start scenario",exact=True).click()
    expect(page.locator("#cv5-sim-feed")).to_have_text("Updates running")
    practice = page.evaluate(f"{app}.getState().items.length")
    assert practice == 3
    page.get_by_role("button", name="Stop updates", exact=True).click()
    expect(page.locator("#cv5-sim-feed")).to_have_text("Position unavailable", timeout=7000)
    assert page.evaluate(f"{app}.getState().items.length") == practice
    assert page.evaluate(f"{app}.getState().plan") is None
    page.get_by_role("button", name="Reconnect", exact=True).click()
    expect(page.locator("#cv5-sim-feed")).to_have_text("Updates running")
    assert page.evaluate(f"{app}.getState().plan") is not None
    page.locator("#cv5-sim-zone").select_option("D")
    page.get_by_role("button",name="Apply zone",exact=True).click()
    page.wait_for_function(f"{app}.getState().plan?.origin.zoneId === 'D'", timeout=6000)
    page.get_by_role("button",name="Send invalid position",exact=True).click()
    expect(page.locator("#cv5-sim-feed")).to_have_text("Position unavailable")
    checks.append("Simulator position control, five-second stale pause, invalid input and reconnection")

    before = page.evaluate(f"{app}.getState().lastGood")
    receiver = page.evaluate(f"""() => {app}.receiveBleObservation({{
      mapId: {json.dumps(map_id)}, zoneId:'C', valid:true, observedAtMs:Date.now(),
      readings:[{{identifier:'test-only',rssiDbm:-55}}]
    }})""")
    assert receiver == {"accepted":True,"routeUsed":False,"valid":True}
    assert page.evaluate(f"{app}.getState().lastGood") == before
    assert page.evaluate(f"{app}.getBleEvidence().observations.length") == 0
    page.get_by_role("button", name="Delivery driver", exact=True).click()
    expect(page.locator("#cv5-order-state")).to_have_text("Ready for handoff")
    page.get_by_role("button", name="Customer", exact=True).click()
    assert page.evaluate(f"{app}.getState().items.map(item => [item.product.id,item.quantity])") == shopper_list
    checks.append("BLE bridge does not steer, simulator creates no physical measurements, workflows retain independent state")
    assert not errors, errors
    assert not requests, requests
    page.close()

    phone = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
    phone.on("pageerror", lambda error: errors.append(str(error)))
    phone.goto((ROOT / "index.html").as_uri())
    phone.locator("#cv5-language").click()
    expect(phone.locator("#clevart-model5")).to_have_attribute("dir","rtl")
    phone.locator("button[data-workspace=driver]").click()
    phone.locator("button[data-provider=keeta]").click()
    expect(phone.locator("#cv5-order-id")).to_have_text("KT-DEMO-208")
    phone.locator("#cv5-start-picking").click()
    expect(phone.locator("#cv5-guide")).to_be_visible()
    assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    phone.locator("button[data-workspace=simulator]").click()
    expect(phone.locator("#cv5-simulator")).to_be_visible()
    assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert not errors, errors
    phone.close()
    checks.append("Mobile-width RTL driver and simulator with no horizontal overflow")
    return checks


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--chromium", type=Path)
    args.add_argument("--output", type=Path)
    options = args.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=str(options.chromium.resolve()) if options.chromium else None
        )
        result = {"browserVersion": browser.version, "checks": test_browser(browser), "status": "passed"}
        browser.close()
    text = json.dumps(result,indent=2,ensure_ascii=False) + "\n"
    if options.output:
        options.output.write_text(text)
    print(text,end="")
