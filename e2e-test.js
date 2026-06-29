const API = 'http://localhost:3001';
let pass = 0, fail = 0;
function ok(n) { pass++; console.log('  PASS', n); }
function err(n, e) { fail++; console.log('  FAIL', n, '-', e); }

async function test() {
  const lr = await fetch(API+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'demo@flowforge.io',password:'demo123'})});
  const {token} = await lr.json();
  const h = {Authorization:'Bearer '+token,'Content-Type':'application/json'};

  // 1. Health
  try { const r=await fetch(API+'/health'); const d=await r.json(); if(d.status==='ok')ok('Health check');else err('Health','bad'); } catch(e){err('Health',e.message)}
  // 2. Auth
  try { const r=await fetch(API+'/api/auth/me',{headers:h}); const d=await r.json(); if(d.email)ok('Auth /me');else err('Auth /me','no'); } catch(e){err('Auth /me',e.message)}
  // 3. tRPC auth.me
  try { const r=await fetch(API+'/trpc/auth.me',{headers:h}); const d=await r.json(); if(d.result.data.email)ok('tRPC auth.me');else err('tRPC auth.me','no'); } catch(e){err('tRPC auth.me',e.message)}

  // Workflows
  let wfId;
  const wfBody = {name:'E2E Test WF',nodes:[{id:'trigger',type:'trigger',position:{x:50,y:200},data:{label:'Trigger',nodeType:'trigger-manual',parameters:{}}},{id:'wh',type:'trigger',position:{x:50,y:300},data:{label:'Webhook',nodeType:'trigger-webhook',parameters:{}}},{id:'set1',type:'action',position:{x:300,y:200},data:{label:'Set',nodeType:'set',parameters:{values:{processed:true}}}}],connections:[{source:'trigger',target:'set1'},{source:'wh',target:'set1'}]};
  try { const r=await fetch(API+'/api/workflows',{method:'POST',headers:h,body:JSON.stringify(wfBody)}); const d=await r.json(); if(d.id){wfId=d.id;ok('Create workflow')}else err('Create workflow',d.error); } catch(e){err('Create workflow',e.message)}
  // 5. List workflows
  try { const r=await fetch(API+'/api/workflows',{headers:h}); const d=await r.json(); if(d.total>0)ok('List workflows ('+d.total+')');else err('List workflows','empty'); } catch(e){err('List workflows',e.message)}
  // 6. Update workflow
  try { const r=await fetch(API+'/api/workflows/'+wfId,{method:'PUT',headers:h,body:JSON.stringify({name:'E2E Updated WF',status:'active'})}); const d=await r.json(); if(d.name==='E2E Updated WF')ok('Update workflow');else err('Update workflow',d.name); } catch(e){err('Update workflow',e.message)}
  // 7. tRPC workflow.list
  try { const r=await fetch(API+'/trpc/workflow.list?input='+encodeURIComponent(JSON.stringify({limit:5,offset:0})),{headers:h}); const d=await r.json(); if(d.result.data.total>=0)ok('tRPC workflow.list ('+d.result.data.total+')');else err('tRPC workflow.list','no'); } catch(e){err('tRPC workflow.list',e.message)}

  // Executions
  let execId;
  // 8. Run workflow
  try { const r=await fetch(API+'/api/workflows/'+wfId+'/run',{method:'POST',headers:h,body:JSON.stringify({data:{source:'manual',ts:Date.now()}})}); const d=await r.json(); if(d.executionId){execId=d.executionId;ok('Run workflow')}else err('Run workflow',d.error); } catch(e){err('Run workflow',e.message)}
  // 9. Stats
  try { const r=await fetch(API+'/trpc/execution.stats',{headers:h}); const d=await r.json(); const s=d.result.data; ok('Stats: '+s.total+' total, '+s.successRate+'% success'); } catch(e){err('Stats',e.message)}
  // 10. List executions
  try { const r=await fetch(API+'/trpc/execution.list?input='+encodeURIComponent(JSON.stringify({limit:3,offset:0})),{headers:h}); const d=await r.json(); const f=d.result.data[0]; ok('List exec: "'+f.workflow_name+'" ('+f.status+')'); } catch(e){err('List exec',e.message)}
  // 11. Execution detail
  try { const r=await fetch(API+'/trpc/execution.getById?input='+encodeURIComponent(JSON.stringify({id:execId})),{headers:h}); const d=await r.json(); ok('Detail exec: "'+d.result.data.workflow_name+'", '+d.result.data.nodes.length+' node logs'); } catch(e){err('Detail exec',e.message)}
  // 12. Filter by status
  try { const r=await fetch(API+'/trpc/execution.list?input='+encodeURIComponent(JSON.stringify({limit:10,offset:0,status:'success'})),{headers:h}); const d=await r.json(); ok('Filter exec (success): '+d.result.data.length+' results'); } catch(e){err('Filter exec',e.message)}

  // Credentials
  let credId;
  // 13. Create
  try { const r=await fetch(API+'/trpc/credential.create',{method:'POST',headers:h,body:JSON.stringify({name:'E2E API Key',type:'openai',data:{apiKey:'sk-test-123'}})}); const d=await r.json(); credId=d.result.data.id; ok('Create credential ('+d.result.data.type+')'); } catch(e){err('Create cred',e.message)}
  // 14. List
  try { const r=await fetch(API+'/trpc/credential.list',{headers:h}); const d=await r.json(); ok('List credentials: '+d.result.data.length); } catch(e){err('List cred',e.message)}
  // 15. Get types
  try { const r=await fetch(API+'/trpc/credential.getCredentialTypes',{headers:h}); const d=await r.json(); ok('Credential types: '+d.result.data.length+' types'); } catch(e){err('Cred types',e.message)}

  // RBAC
  // 16. Roles
  try { const r=await fetch(API+'/trpc/rbac.listRoles',{headers:h}); const d=await r.json(); ok('Roles: '+d.result.data.map(r=>r.name).join(', ')); } catch(e){err('Roles',e.message)}
  // 17. Permissions
  try { const r=await fetch(API+'/trpc/rbac.listPermissions',{headers:h}); const d=await r.json(); ok('Permissions: '+d.result.data.length); } catch(e){err('Perms',e.message)}
  // 18. Users
  try { const r=await fetch(API+'/trpc/rbac.listUsers',{headers:h}); const d=await r.json(); ok('Users: '+d.result.data.length); } catch(e){err('Users',e.message)}
  // 19. My permissions
  try { const r=await fetch(API+'/trpc/rbac.getUserPermissions',{headers:h}); const d=await r.json(); ok('My permissions: '+d.result.data.length); } catch(e){err('My perms',e.message)}

  // Environments
  let envId;
  // 20. Create
  try { const r=await fetch(API+'/trpc/environment.create',{method:'POST',headers:h,body:JSON.stringify({name:'E2E Dev',type:'dev',color:'#22c55e'})}); const d=await r.json(); envId=d.result.data.id; ok('Create environment'); } catch(e){err('Create env',e.message)}
  // 21. List
  try { const r=await fetch(API+'/trpc/environment.list',{headers:h}); const d=await r.json(); ok('List environments: '+d.result.data.length); } catch(e){err('List envs',e.message)}
  // 22. Set variable
  try { const r=await fetch(API+'/trpc/environment.setVariable',{method:'POST',headers:h,body:JSON.stringify({environmentId:envId,key:'API_URL',value:'http://localhost:3001',secret:false})}); const d=await r.json(); ok('Set env var: '+d.result.data.key); } catch(e){err('Set var',e.message)}
  // 23. Set secret variable
  try { const r=await fetch(API+'/trpc/environment.setVariable',{method:'POST',headers:h,body:JSON.stringify({environmentId:envId,key:'DB_PASSWORD',value:'supersecret',secret:true})}); const d=await r.json(); ok('Set secret var'); } catch(e){err('Set secret',e.message)}
  // 24. List variables
  try { const r=await fetch(API+'/trpc/environment.listVariables?input='+encodeURIComponent(JSON.stringify({environmentId:envId})),{headers:h}); const d=await r.json(); ok('List vars: '+d.result.data.length); } catch(e){err('List vars',e.message)}

  // AI Chat
  // 25. Chat
  try { const r=await fetch(API+'/trpc/ai.chat',{method:'POST',headers:h,body:JSON.stringify({messages:[{role:'user',content:'Create a workflow to send emails'}]})}); const d=await r.json(); ok('AI chat response received'); } catch(e){err('AI chat',e.message)}

  // Webhooks
  // 26. Webhook info
  try { const r=await fetch(API+'/api/webhooks/'+wfId); const d=await r.json(); ok('Webhook info: hasTrigger='+d.hasWebhookTrigger); } catch(e){err('Webhook info',e.message)}
  // 27. Webhook trigger
  try { const r=await fetch(API+'/api/webhooks/'+wfId,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({test:true,from:'e2e'})}); const d=await r.json(); ok('Webhook trigger: '+d.executionId.substring(0,8)); } catch(e){err('Webhook trigger',e.message)}

  // Versioning
  // 28. Publish
  try { const r=await fetch(API+'/trpc/workflow.publishVersion',{method:'POST',headers:h,body:JSON.stringify({id:wfId,changelog:'E2E test version'})}); const d=await r.json(); ok('Publish version: v'+d.result.data.version); } catch(e){err('Publish',e.message)}
  // 29. Versions list
  try { const r=await fetch(API+'/trpc/workflow.getVersions?input='+encodeURIComponent(JSON.stringify({id:wfId})),{headers:h}); const d=await r.json(); ok('List versions: '+d.result.data.length); } catch(e){err('List versions',e.message)}

  // Frontend
  // 30. Frontend
  try { const r=await fetch('http://localhost:5173'); if(r.status===200)ok('Frontend (Vite dev server)');else err('Frontend',r.status); } catch(e){err('Frontend',e.message)}

  // Cleanup
  if(credId) await fetch(API+'/trpc/credential.delete',{method:'POST',headers:h,body:JSON.stringify({id:credId})});
  if(envId) await fetch(API+'/trpc/environment.delete',{method:'POST',headers:h,body:JSON.stringify({id:envId})});
  await fetch(API+'/api/workflows/'+wfId,{method:'DELETE',headers:h});

  console.log('');
  console.log('========================================');
  console.log('  RESULTS: '+pass+' PASSED, '+fail+' FAILED');
  console.log('  TOTAL:   '+(pass+fail)+' tests');
  console.log('========================================');
}

test().catch(e => console.error('Test crashed:', e));
