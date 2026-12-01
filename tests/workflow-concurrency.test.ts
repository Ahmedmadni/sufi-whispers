import {expect,test} from "bun:test";
import {readFileSync} from "node:fs";
test("PR workflows cancel obsolete queued runs so the latest commit receives validation",()=>{
 for(const path of [".github/workflows/quality.yml",".github/workflows/android-debug.yml",".github/workflows/preview-smoke.yml",".github/workflows/android-book-smoke.yml"]){
  const source=readFileSync(path,"utf8");
  expect(source).toContain("concurrency:");
  expect(source).toContain("github.event.pull_request.number || github.ref");
  expect(source).toContain("cancel-in-progress: true");
 }
});
