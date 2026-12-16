import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import { forecastStep, forecastSteps, legacyWorkspaceRoutes, resultView, workspaceSection } from '../src/lib/workspaceNavigation.ts';
import { newerRelease } from '../src/lib/releaseVersion.ts';

test('old entry points lead to the one guided flow',()=>{
  const routes=Object.fromEntries(legacyWorkspaceRoutes.map(route=>[route.path,route.to]));
  assert.equal(routes.models,'/workspace/forecast');
  assert.equal(routes.analysis,'/workspace/results?view=details');
  assert.equal(routes.insights,'/workspace/results?view=insights');
  assert.equal(routes.reports,'/workspace/results?view=downloads');
  assert.equal(routes['forecast/advanced'],'/workspace/forecast?settings=final');
  assert.equal(forecastSteps.length,4);
});
test('reports and results never appear as two active navigation choices',()=>{
  assert.equal(workspaceSection('/workspace/results','?view=downloads'),'reports');
  assert.equal(workspaceSection('/workspace/results','?view=inventory'),'results');
  assert.equal(workspaceSection('/workspace/results','?view=insights'),'results');
  assert.equal(workspaceSection('/workspace/forecast','?settings=models'),'new');
  assert.equal(workspaceSection('/workspace/history',''),'history');
});
test('all workspace areas retain the same four-step progress',()=>{
  assert.equal(forecastStep('/workspace'),0);
  assert.equal(forecastStep('/workspace/data'),1);
  assert.equal(forecastStep('/workspace/forecast'),2);
  assert.equal(forecastStep('/workspace/results'),3);
  assert.equal(forecastStep('/workspace/history'),3);
  assert.equal(resultView('details'),'Detailed stats');
  assert.equal(resultView('insights'),'AI insights');
  assert.equal(resultView('unknown'),'Summary');
});
test('only a genuine release change asks an open tab to refresh',()=>{
  assert.equal(newerRelease('current',{version:'next'}),true);
  for(const payload of [{version:'current'},{version:''},{version:' '},{version:42},{},null,'offline'])assert.equal(newerRelease('current',payload),false);
  assert.equal(newerRelease('',{version:'next'}),false);
});

test('host redirects and release caching match the guided client routes',()=>{
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
  for(const route of legacyWorkspaceRoutes){const redirect=config.redirects.find((item:{source:string})=>item.source==='/workspace/'+route.path);assert.equal(redirect?.destination,route.to);}
  const manifest=config.headers.find((item:{source:string})=>item.source==='/version.json');
  assert.ok(manifest.headers.some((item:{key:string;value:string})=>item.key==='Cache-Control'&&item.value==='no-store'));
});
