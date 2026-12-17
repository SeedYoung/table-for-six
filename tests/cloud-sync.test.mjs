import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = path => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

// The cloud function cannot import from src/, so it carries its own copy of the
// rule modules. These two tests are what stops the copies from drifting apart:
// if you edit src/lib/events.mjs, copy it over or this fails.
for (const name of ['events.mjs', 'verify.mjs']) {
  test(`cloudfunctions/api/lib/${name} is still identical to src/lib/${name}`, () => {
    assert.equal(read(`../cloudfunctions/api/lib/${name}`), read(`../src/lib/${name}`))
  })
}
