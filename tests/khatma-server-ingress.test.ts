import {expect,test} from "bun:test";
import {khatmaServerIngress as ingress} from "../src/lib/khatma-server-ingress";
test("unconfigured gateway fails closed and leaves SSR alone",async()=>{
 expect(await ingress(new Request("https://app.test/"),{})).toBeNull();
 expect((await ingress(new Request("https://app.test/api/khatma/list"),{}))?.status).toBe(503);
 expect((await ingress(new Request("https://app.test/api/khatma/list",{headers:{"x-khatma-verified-identity":"fake","x-khatma-ingress-secret":"fake"}}),{KHATMA_INGRESS_SECRET:"a".repeat(32)}))?.status).toBe(503);
});
