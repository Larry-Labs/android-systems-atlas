import assert from 'node:assert/strict';
import { domains } from '../site/data.js';
import { scenes } from '../site/reading-scenes.js';
import { sourcesFor } from '../site/reading-sources.js';

const fullTopics = new Set(['audio','virtualization']);
const domainIds = domains.map(domain=>domain.id).filter(id=>!fullTopics.has(id));
assert.equal(domainIds.length,16);
const supplements = ['process','trackBuffer','routePath','capture','fastRpc','startup','lookup','oneWay','acceleration','iioSampling'];
assert.deepEqual(Object.keys(scenes).sort(),[...domainIds,...supplements].sort());
for (const key of [...domainIds,...supplements]) {
  const scene = scenes[key];
  assert.ok(scene,key);
  const pair = value => {
    assert.equal(value.length,2,key);
    assert.ok(value.every(text=>text.trim()),key);
    assert.doesNotMatch(value[1],/[\u4e00-\u9fff]/,key);
  };
  if (scene.label) {
    pair(scene.label);
    for (const [name,value] of scene.notes) {pair(name);pair(value);}
  }
  pair(scene.title);
  pair(scene.summary);
  if (domainIds.includes(key)) {
    assert.ok(scene.notes.length>=4,key);
    for (const [name,value] of scene.notes) {pair(name);pair(value);}
    assert.deepEqual(scene.notes.slice(-2).map(([label])=>label[0]),['Android 版本','设备形态']);
  }
  if(domainIds.includes(key)){
    const text=JSON.stringify([scene.title,scene.summary,scene.rows,scene.edges,scene.notes]).toLowerCase();
    const terms=domains.find(d=>d.id===key).terms;
    for (const term of terms) assert.ok(text.includes(term.toLowerCase()),key+' missing '+term);
  }
  const nodes = scene.rows.flatMap(row=>{assert.equal(row.length,3);return row.slice(1);});
  const ids = nodes.map(n=>n.id);
  assert.equal(new Set(ids).size,nodes.length);
  const connected = new Set([ids[0]]);
  for (const record of [scene,...nodes,...scene.edges]) {
    assert.ok(record.refs?.length,key+' needs a targeted reference');
    const refs = record.refs || scene.refs;
    assert.ok(refs.length,key);
    for (const source of sourcesFor(refs)) {
      assert.ok(source?.title,key);
      assert.equal(new URL(source.url).protocol,'https:');
    }
    if (record!==scene) pair(record.detail);
  }
  for (const {from,to,kind,title} of scene.edges) {
    assert.ok(['data','control','reply','relation'].includes(kind));
    assert.ok(ids.includes(from)&&ids.includes(to)&&from!==to,key);
    pair(title);
  }
  for (const _ of nodes) for (const {from,to} of scene.edges) {
    if (connected.has(from)||connected.has(to)) {connected.add(from);connected.add(to);}
  }
  assert.equal(connected.size,nodes.length,key);
}

// Pin the important distinctions in the foundation maps.
function hasLink(key,from,to,kind) {
  assert.ok(scenes[key].edges.some(e=>e.from===from && e.to===to && e.kind===kind),
    `${key}: ${from} -> ${to} (${kind})`);
}
for(const key of ['startup','lookup','oneWay']) assert.equal(scenes[key].flow,false,key);
hasLink('startup','zyg','system','control');
hasLink('startup','system','sensor','control');
hasLink('lookup','server','registry','control');
hasLink('lookup','registry','client','reply');
hasLink('lookup','server','proxy','reply');
hasLink('lookup','queue','connection','control');
assert.ok(!scenes.oneWay.edges.some(e=>e.kind==='reply'));
hasLink('acceleration','service','hal','control');
hasLink('acceleration','writer','dispatch','data');
hasLink('acceleration','dispatch','listener','data');
hasLink('iioSampling','chip','trigger','reply');
hasLink('iioSampling','chip','handler','data');
hasLink('iioSampling','handler','buffer','data');
hasLink('iioSampling','buffer','reader','data');
for(const key of ['acceleration','iioSampling']) assert.equal(scenes[key].flow,true,key);
console.log(`PASS: 16 domain chapters, ${supplements.length} supplementary maps, citations and connected paths`);
