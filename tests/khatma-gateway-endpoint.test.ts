import {expect,test} from "bun:test";
import {khatmaGatewayEndpoint as endpoint} from "../src/lib/khatma-gateway-endpoint";
test("gateway uses HTTPS and explicit operations",()=>{
 expect(endpoint("https://example.test/api/khatma/","list")).toBe("https://example.test/api/khatma/list");
 expect(()=>endpoint("http://example.test/api/khatma","list")).toThrow();
 expect(()=>endpoint("https://example.test/api/khatma","../other")).toThrow();
 expect(()=>endpoint("https://user:pass@example.test/api/khatma","list")).toThrow();
});
