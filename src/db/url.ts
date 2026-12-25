/**
 * Hosts such as Neon give an address with sslmode=require. The driver already checks the certificate fully in that case,
 * but warns that this will change: saying so explicitly keeps the strict check, now and after its next version.
 */
export const strictSsl = (url: string) => (/uselibpqcompat=true/.test(url) ? url : url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full"));
