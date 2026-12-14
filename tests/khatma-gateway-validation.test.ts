import { expect, test } from "bun:test";
import { parseKhatmaGatewayRequest as parse } from "../src/lib/khatma-gateway-validation";
const token = "12345678-1234-4234-8234-123456789abc";
test("gateway accepts valid operations",()=>{
 expect(parse("list", '{"p_id":null}')).not.toBeNull();
 expect(parse("mine", JSON.stringify({p_token:token}))).not.toBeNull();
 expect(parse("create",JSON.stringify({p_name:"أحمد",p_reason:"دعاء",p_parts:[1,2,3],p_token:token}))).not.toBeNull();
});
test("gateway rejects unknown operations and invalid payloads",()=>{
 expect(parse("constructor","{}")).toBeNull();
 expect(parse("mine",JSON.stringify({p_token:token,extra:true}))).toBeNull();
 expect(parse("mine",'{"p_token":"bad"}')).toBeNull();
 expect(parse("create",JSON.stringify({p_name:"a",p_reason:"b",p_parts:[1,1,2],p_token:token}))).toBeNull();
 expect(parse("list"," ".repeat(8193))).toBeNull();
 expect(parse("list","null")).toBeNull();
});
