function createClevartMapView(canvas, options) {
  'use strict';

  const { map, products, planner } = options;
  const themes = {
    A: { top: '#d9edce', front: '#8eb68c', side: '#779d76', stock: ['#64a266', '#e0a450', '#8cba75'], sign: '#387551' },
    B: { top: '#f3e1bd', front: '#c5a578', side: '#ac885c', stock: ['#d5a259', '#f6e4bb', '#718c68'], sign: '#93652f' },
    C: { top: '#d9eaf1', front: '#9abacb', side: '#789dae', stock: ['#f4fbfd', '#8bb5ce', '#b4d5e6'], sign: '#487791' },
    D: { top: '#e8e2ef', front: '#b8abc9', side: '#9f91b4', stock: ['#b19bc8', '#9ac7bb', '#f1ebdf'], sign: '#76628e' },
  };
  const nodesById = planner.nodes;
  const shelves = products.map(product => {
    const node = nodesById.get(product.nodeId);
    const display=map.shelfDisplays?.[product.id];
    return {product,node,display,...(display??{x:node.x,y:node.y,w:0,d:0,h:0})};
  });
  let frame = null;
  let cache = '';

  function projection(mode) {
    const is3D = mode === '3d';
    const raw = (x, y, z = 0) => is3D
      ? { x: .94 * x - .42 * y, y: .24 * x + .68 * y - z }
      : { x, y };
    const corners = [raw(0, 0), raw(map.width, 0), raw(map.width, map.height), raw(0, map.height)];
    const left = Math.min(...corners.map(p => p.x)) - 32;
    const top = Math.min(...corners.map(p => p.y)) - (is3D ? 76 : 30);
    const width = Math.ceil(Math.max(...corners.map(p => p.x)) - left + 32);
    const height = Math.ceil(Math.max(...corners.map(p => p.y)) - top + 44);
    return {
      is3D, width, height,
      project(x, y, z = 0) {
        const p = raw(x, y, z);
        return { x: p.x - left, y: p.y - top };
      },
    };
  }

  function draw(view, { mode, language, labels, inspected }) {
    const shape = projection(mode);
    canvas.style.aspectRatio = `${shape.width} / ${shape.height}`;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width > 2 ? rect.width : (canvas.clientWidth > 2 ? canvas.clientWidth : 640);
    const scale = width / shape.width;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const signature = JSON.stringify([mode, language, width, dpr, inspected,
      view.position && [view.position.x, view.position.y, view.position.precision],
      view.plan?.points.map(p => [p.x, p.y]), view.leg?.points.map(p => [p.x, p.y]),
      view.items.map(i => [i.product.id, i.status]), view.nextProduct?.id, view.pendingDeparture]);
    if (signature === cache) return;
    cache = signature;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(shape.height * scale * dpr));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(pixelWidth / shape.width, 0, 0, pixelHeight / shape.height, 0, 0);
    ctx.clearRect(0, 0, shape.width, shape.height);
    ctx.fillStyle = '#edecf3';
    ctx.fillRect(0, 0, shape.width, shape.height);

    const point = (p, z = 0) => shape.project(p.x, p.y, z);
    const face = (x, y, w, d, z = 0) => [shape.project(x, y, z), shape.project(x + w, y, z), shape.project(x + w, y + d, z), shape.project(x, y + d, z)];
    const lineWidth = Math.max(1, .8 / scale);
    const small = Math.max(13, 10.5 / scale);
    const pinRadius = Math.max(10, 8 / scale);
    const pickupRadius = Math.max(4.2, 3.2 / scale);
    const activeWidth = Math.max(6.5, 4.5 / scale);

    function polygon(points, fill, outline, borderWidth = 1) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = borderWidth; ctx.stroke(); }
    }

    function stroke(points, color, width, dash = []) {
      if (!points || points.length < 2) return;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.moveTo(points[0].x, points[0].y);
      for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    function circle(p, radius, fill, outline, width = 1) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = width; ctx.stroke(); }
    }

    function rounded(x, y, w, h, radius, fill, outline) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = lineWidth; ctx.stroke(); }
    }

    function caption(value, p, size, color, weight = 700, maxWidth) {
      ctx.font = `${weight} ${size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      if (maxWidth) ctx.fillText(value, p.x, p.y, maxWidth);
      else ctx.fillText(value, p.x, p.y);
    }

    function tag(value, p, size, fill, color, border, maxWidth = 160) {
      ctx.font = `750 ${size}px system-ui, sans-serif`;
      const w = Math.min(maxWidth, ctx.measureText(value).width + size * .95);
      const h = size * 1.52;
      rounded(p.x - w / 2, p.y - h / 2, w, h, h * .25, fill, border);
      caption(value, p, size, color, 750, w - size * .45);
    }

    function cuboid(x, y, w, d, h, colors) {
      const bottom = face(x, y, w, d), top = face(x, y, w, d, h);
      if (shape.is3D) {
        polygon([bottom[1], bottom[2], top[2], top[1]], colors.side, '#607b6b35');
        polygon([bottom[2], bottom[3], top[3], top[2]], colors.front, '#607b6b35');
      }
      polygon(top, colors.top, '#71938155', lineWidth);
    }

    const floor = face(0, 0, map.width, map.height);
    if (shape.is3D) {
      const underside = face(0, 0, map.width, map.height, -11);
      polygon(underside.map(p => ({ x: p.x + 5, y: p.y + 12 })), '#dedbe8');
      polygon([floor[1], floor[2], underside[2], underside[1]], '#b3b1c7');
      polygon([floor[2], floor[3], underside[3], underside[2]], '#c5c2d3');
    }
    polygon(floor, '#fcfbf7', '#c8c5d6', lineWidth);
    for (let x = map.width/16; x < map.width; x += map.width/16) stroke([shape.project(x, 0), shape.project(x, map.height)], '#ece9e9', .8);
    for (let y = map.height/12; y < map.height; y += map.height/12) stroke([shape.project(0, y), shape.project(map.width, y)], '#ece9e9', .8);

    // Walkable areas and their graph paths use exactly the same coordinates as routing.
    for (const edge of map.edges) {
      const from = nodesById.get(edge.from), to = nodesById.get(edge.to);
      stroke([point(from), point(to)], '#e9e6f2', 26);
      stroke([point(from), point(to)], '#dad6e9', 1.1);
    }

    const fixtures = [];
    for (const f of map.fixtures??[]) fixtures.push({...f,colors:themes[f.zoneId]});
    for (const shelf of shelves) if(shelf.display) fixtures.push({ ...shelf, colors: themes[shelf.product.zoneId] });
    fixtures.sort((a, b) => shape.project(a.x + a.w / 2, a.y + a.d / 2).y - shape.project(b.x + b.w / 2, b.y + b.d / 2).y);
    for (const fixture of fixtures) {
      const { x, y, w, d, h, colors } = fixture;
      if (shape.is3D) polygon(face(x + 5, y + 7, w, d), '#52765e17');
      cuboid(x, y, w, d, h, colors);
      if (!fixture.product) continue;
      const topHeight = shape.is3D ? h : 0;
      for (let row = 0; row < 2; row++) {
        for (let column = 0; column < 3; column++) {
          const stock = colors.stock[(row + column) % colors.stock.length];
          polygon(face(x+w*.10+column*w*.28,y+d*.10+row*d*.35,w*.20,d*.24,topHeight+1),stock,'#60678130',.7);
        }
      }
    }

    for (const section of map.sections) {
      const colors = themes[section.id];
      const name = width < 530 ? section.id : `${section.id} · ${section.name[language]}`;
      const label=map.zoneLabels?.[section.id]??nodesById.get(map.representatives[section.id]);
      const anchor = shape.project(label.x,label.y,shape.is3D ? 7 : 0);
      const maxWidth = width < 530 ? 80 : 155;
      tag(name, anchor, Math.max(15, 12 / scale), '#ffffff', colors.sign, '#dedbe7', maxWidth);
    }

    const entrance = nodesById.get('ENTRY');
    tag(map.zones.ENTRY[language], shape.project(map.entranceLabel?.x??entrance.x,map.entranceLabel?.y??entrance.y), small, '#ffffff', '#544970', '#dedbe7', 150);
    const entryPoint = point(entrance);
    circle(entryPoint, pickupRadius + 2, '#fff', '#9e95b8', 1.6);

    // Draw the route over the floor and fixtures so the next walking segment stays legible.
    if (view.plan?.points.length > 1&&!view.pendingDeparture) stroke(view.plan.points.map(p => point(p, 1)), '#a89abc', Math.max(2.8, 2.4 / scale), [9, 7]);
    if (view.leg?.points.length > 1&&!view.pendingDeparture) {
      const path = view.leg.points.map(p => point(p, 1));
      stroke(path, '#fff', activeWidth + 3.5);
      stroke(path, '#6551b4', activeWidth);
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
        if (length < Math.max(32, 18 / scale)) continue;
        const ux = dx / length, uy = dy / length;
        const x = a.x + dx * .55, y = a.y + dy * .55, r = activeWidth * .8;
        stroke([{ x: x - r * ux + r * .58 * uy, y: y - r * uy - r * .58 * ux }, { x: x + r * .35 * ux, y: y + r * .35 * uy }, { x: x - r * ux - r * .58 * uy, y: y - r * uy + r * .58 * ux }], '#fff', Math.max(1.6, activeWidth * .3));
      }
    }

    const items = new Map(view.items.map(item => [item.product.id, item]));
    const hitTargets = [];
    for (const shelf of shelves) {
      const { product, node, x, y, w, d, h } = shelf;
      const pickup = point(node, 1);
      const labelPoint = shelf.display?shape.project(x+w/2,y+d/2,shape.is3D?h+2:0):{x:pickup.x+small*.8,y:pickup.y-small*1.3};
      const next = view.nextProduct?.id === product.id;
      const selected = inspected === product.id;
      const item = items.get(product.id);
      if (next) circle(pickup, pinRadius + 5, '#ffe5a751', '#b77717', Math.max(2.3, 1.6 / scale));
      else if (selected) circle(pickup, pinRadius + 3, '#ffefce88', '#b78a31', 2);
      circle(pickup, pickupRadius, next ? '#e7a645' : item?.status === 'remaining' ? '#6551b4' : item?.status === 'collected' ? '#a5bba9' : '#8585a4', '#ffffff', lineWidth);
      tag(product.shelf, labelPoint, small, next ? '#fff0cf' : selected ? '#fff6df' : '#ffffff', next ? '#865410' : '#4c456c', next ? '#d89c36' : selected ? '#b69549' : '#e1ddec', 87);
      hitTargets.push({ product, pickup, label: labelPoint });
    }

    for(const beacon of map.beacons??[]){
      const p=point(beacon,2),r=pickupRadius+1;
      polygon([{x:p.x,y:p.y-r},{x:p.x+r,y:p.y},{x:p.x,y:p.y+r},{x:p.x-r,y:p.y}],'#3b5279','#fff',lineWidth);
      tag('BLE '+beacon.zoneId,{x:p.x,y:p.y-r-small},small*.85,'#fff','#354a70','#d3d8e4',85);
    }

    if (view.position) {
      const p = point(view.position, 1);
      if (view.position.precision === 'zone') circle(p, pinRadius * 2.25, '#4486bf1b', '#7b9cbc', Math.max(1.5, lineWidth));
      circle(p, pinRadius + 3, '#ffffff', '#1c568d24', 1.5);
      circle(p, pinRadius, view.position.precision === 'zone' ? '#6587aa' : '#346cbd');
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(pinRadius / 13, pinRadius / 13);
      stroke([{ x: -8, y: -6 }, { x: -5, y: -6 }, { x: -2, y: 3 }, { x: 6, y: 3 }, { x: 9, y: -3 }, { x: -4, y: -3 }], '#ffffff', 1.9);
      circle({ x: -1, y: 7 }, 1.8, '#ffffff');
      circle({ x: 6, y: 7 }, 1.8, '#ffffff');
      ctx.restore();
    }

    frame = { ...shape, hitTargets, scale };
  }

  function pick(clientX, clientY) {
    if (!frame) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = (clientX - rect.left) * frame.width / rect.width;
    const y = (clientY - rect.top) * frame.height / rect.height;
    let closest = null, distance = Infinity;
    for (const target of frame.hitTargets) {
      const d = Math.min(Math.hypot(x - target.pickup.x, y - target.pickup.y), Math.hypot(x - target.label.x, y - target.label.y));
      if (d < distance) { distance = d; closest = target.product; }
    }
    return distance <= Math.max(24, 15 / frame.scale) ? closest : null;
  }

  return { draw, pick };
}
