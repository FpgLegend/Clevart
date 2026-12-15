import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const read=name=>readFileSync(resolve(root,name),'utf8').trim();
const markup=read('src/template.html'),css=read('src/style.css');
const labels=JSON.parse(read('src/labels.js').replace(/^const CLEVART_LABELS = /,'').replace(/;$/,''));
const script=`(${read('src/app.js')})(${read('src/core.js')},${JSON.stringify(labels)},${read('src/artwork.js')},${read('src/map-view.js')},${read('src/engineering.js')},${read('src/lab-ui.js')},${read('src/order-flow.js')},${read('src/workspaces.js')});`;
new Function(script);
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#18223e"><title>Clevart · Model 6</title><style id="clevart-style">${css}</style></head><body>${markup}<script>${script}</script></body></html>
`;
writeFileSync(resolve(root,'index.html'),html);
if(process.argv[2])writeFileSync(resolve(process.argv[2]),html);
const core=new Function('return ('+read('src/core.js')+')')()();
writeFileSync(resolve(root,'docs','dataset-template.json'),JSON.stringify(core.defaultDataset,null,2)+'\n');
console.log('Built Clevart Model 6',Buffer.byteLength(html),'bytes');
