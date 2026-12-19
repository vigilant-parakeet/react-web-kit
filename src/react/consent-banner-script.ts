import type { ConsentConfiguration } from '../consent/consent-configuration.js';
import { ConsentCookie } from '../consent/consent-cookie.js';

/**
 * The inline script the provider renders into the server HTML. When the page is parsed, before the banner is,
 * it hides the banner if the consent cookie holds a valid choice for the current version, deciding like
 * `ConsentManager.start`. It only adds a `<style>` to `<head>`, so it changes no element React hydrates; the
 * rule matches the banner only while its status is `unknown`, so the provider's own reading takes over once
 * it has started.
 */
export class ConsentBannerScript {
  private static readonly hidingRule = '.wk-consent-banner[data-consent-status="unknown"]{display:none!important}';

  // Kept as plain ES5 text, not a serialized function, so no bundler or transpiler can change it.
  private static readonly body = [
    'try{',
    'var p=n+"=",c=document.cookie.split(";");',
    'for(var i=0;i<c.length;i++){',
    'var e=c[i].trim();',
    'if(e.indexOf(p)!==0)continue;',
    'var r=JSON.parse(decodeURIComponent(e.slice(p.length)));',
    'if(r!==null&&typeof r==="object"&&r.version===v&&typeof r.updatedAt==="string"&&Array.isArray(r.granted)',
    '&&r.granted.every(function(g){return typeof g==="string"})){',
    'var s=document.createElement("style");s.textContent=h;document.head.appendChild(s)',
    '}',
    'return',
    '}',
    '}catch(x){}',
  ].join('');

  static source(configuration: ConsentConfiguration, version: string): string {
    const name = configuration.cookie?.name ?? ConsentCookie.defaultName;
    const args = [name, version, ConsentBannerScript.hidingRule].map(ConsentBannerScript.literal).join(',');
    return `(function(n,v,h){${ConsentBannerScript.body}})(${args})`;
  }

  private static literal(value: string): string {
    return JSON.stringify(value).replace(/</g, '\\u003c');
  }
}
