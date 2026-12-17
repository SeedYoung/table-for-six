import test from 'node:test'
import assert from 'node:assert/strict'
import { checkRealName, checkIdNumber, idTail } from '../src/lib/verify.mjs'

test('an 18-digit resident ID must carry its GB 11643 check digit', () => {
  assert.equal(checkIdNumber('440301199003078117'), true)
  assert.equal(checkIdNumber('110105198812250320'), true)
  assert.equal(checkIdNumber('310115200001010016'), true)
  // A single flipped digit breaks the checksum.
  assert.equal(checkIdNumber('440301199003078118'), false)
  assert.equal(checkIdNumber('110105198812250321'), false)
})
test('the X check digit is accepted in either case', () => {
  assert.equal(checkIdNumber('44030119900307815X'), true)
  assert.equal(checkIdNumber('44030119900307815x'), true)
})
test('a wrong shape or an impossible birth date is rejected', () => {
  for (const bad of ['', '4403011990030781', '4403011990030781177', '440301199003078117a', 'abc', null, undefined]) {
    assert.equal(checkIdNumber(bad), false, String(bad))
  }
  // 1990-13-07 is not a real date even though the checksum could line up.
  assert.equal(checkIdNumber('440301199013078112'), false)
  // Born in the future.
  assert.equal(checkIdNumber('440301209912310012'), false)
})
test('a real name needs at least two characters and no digits', () => {
  for (const good of ['张三', '李思远', 'Nina Chen', '阿May', '买买提·艾力']) {
    assert.equal(checkRealName(good), true, good)
  }
  for (const bad of ['', ' ', '张', '123', '张三123', null, undefined, 'a'.repeat(21)]) {
    assert.equal(checkRealName(bad), false, String(bad))
  }
})
test('only the last four digits are kept for display', () => {
  assert.equal(idTail('440301199003078117'), '8117')
  assert.equal(idTail('44030119900307815x'), '815X')
  assert.equal(idTail(''), '')
})
