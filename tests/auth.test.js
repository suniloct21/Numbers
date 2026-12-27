import test from 'node:test';
import assert from 'node:assert/strict';
import {approved, observeFamily, signInMessage} from '../dist/js/auth.js';

const user = {uid:'parent',emailVerified:true,providerData:[{providerId:'google.com'}]};
test('only verified Google users with exact approved UIDs pass',()=>{
  assert.ok(approved(user,['parent']));
  for(const other of [null,{...user,uid:'Parent'},{...user,emailVerified:false},{...user,providerData:[]}]){
    assert.equal(approved(other,['parent']),false);
  }
  assert.equal(approved(user,[]),false);
});

function setup(){
  const events=[];
  const client={
    listen(next,fail){this.next=next;this.fail=fail;},
    async login(){return user;},
    async logout(){this.next(null);}
  };
  const view={open:u=>events.push(['open',u.uid]),lock:(msg,mode)=>events.push([mode,msg])};
  return {client,events,actions:observeFamily(client,['parent'],view)};
}

test('popup success alone never opens the app, listener also handles remote logout',async()=>{
  const {client,events,actions}=setup();
  client.next(null);
  await actions.login();
  assert.equal(events.at(-1)[0],'busy');
  client.next(user);
  assert.deepEqual(events.at(-1),['open','parent']);
  client.next(null);
  assert.equal(events.at(-1)[0],'login');
  client.fail();
  assert.equal(events.at(-1)[0],'reload');
});

test('unapproved restored session signs out even before first interaction',()=>{
  const {client,events}=setup();
  client.next({...user,uid:'other'});
  assert.deepEqual(events.map(e=>e[0]),['busy','login']);
  assert.match(events.at(-1)[1],/family list/);
});

test('failed sign out stays locked and allows retry',async()=>{
  const {client,events,actions}=setup();
  client.next(user);
  client.logout=async()=>{throw Error()};
  await actions.logout();
  assert.equal(events.at(-1)[0],'logout');
});

test('popup rejection and late errors cannot overwrite newer listener state',async()=>{
  const {client,events,actions}=setup();
  client.login=async()=>{throw {code:'auth/popup-blocked'}};
  await actions.login();
  assert.match(events.at(-1)[1],/pop-ups/);
  client.login=async()=>{client.next(user);throw Error()};
  await actions.login();
  assert.equal(events.at(-1)[0],'open');
  assert.match(signInMessage({code:'auth/popup-closed-by-user'}),/cancelled/);
  assert.match(signInMessage({code:'auth/network-request-failed'}),/internet/);
  assert.match(signInMessage({code:'auth/unauthorized-domain'}),/configuration/);
  assert.match(signInMessage({code:'auth/configuration-not-found'}),/configuration/);
});
