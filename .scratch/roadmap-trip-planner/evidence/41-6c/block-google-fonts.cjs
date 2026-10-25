// Preloaded into the build and its workers: Google font hosts cannot resolve or fetch.
const dns=require('node:dns');const fs=require('node:fs');
const log=process.env.FONT_NETWORK_LOG;
function isBlocked(value){return /(^|\/)fonts\.(googleapis|gstatic)\.com(:|\/|$)/i.test(String(value))}
function reject(host){if(log)fs.appendFileSync(log,`BLOCKED ${host}\n`);throw new Error(`Google font network access blocked: ${host}`)}
if(log)fs.appendFileSync(log,`Guard loaded in process ${process.pid}\n`);
const lookup=dns.lookup;dns.lookup=function(host,...args){if(isBlocked(host))reject(host);return lookup.call(this,host,...args)};
const fetch=globalThis.fetch;globalThis.fetch=function(input,...args){const url=input?.url??input;if(isBlocked(url))reject(url);return fetch.call(this,input,...args)};
for(const name of ['node:http','node:https']){const module=require(name);for(const method of ['get','request']){const original=module[method];module[method]=function(input,...args){const host=input?.hostname??input?.host??input;if(isBlocked(host))reject(host);return original.call(this,input,...args)}}}
