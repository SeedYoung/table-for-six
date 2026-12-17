import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// 比的是内容，不是换行风格：Windows 检出 CRLF、Linux 检出 LF，不归一化的话
// 这个测试会在 CI 上以「文件不一致」的样子失败。
const read = path =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')

// The cloud function cannot import from src/, so it carries its own copy of the
// rule modules. These two tests are what stops the copies from drifting apart:
// if you edit src/lib/events.mjs, copy it over or this fails.
for (const name of ['events.mjs', 'verify.mjs']) {
  test(`cloudfunctions/api/lib/${name} is still identical to src/lib/${name}`, () => {
    assert.equal(read(`../cloudfunctions/api/lib/${name}`), read(`../src/lib/${name}`))
  })
}
