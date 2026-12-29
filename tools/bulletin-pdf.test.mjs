// node --test tools/bulletin-pdf.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { hideMeetingCodes as hide } from './bulletin-pdf.mjs';

test('Zoom codes are removed, the rest of the notice stays', () => {
  assert.equal(hide('Zoom으로 참여할 수 있습니다. (ID: 123 456 7890, PW: 1234)'), 'Zoom으로 참여할 수 있습니다.');
  assert.equal(hide('Zoom ID: 123-456-7890, 비밀번호는 1234 입니다.'), 'Zoom 입니다.');
  assert.equal(hide('접속: https://us02web.zoom.us/j/123?pwd=ab 로 오세요'), '접속: 로 오세요');
});
test('ordinary notices are untouched', () => {
  for (const t of ['(필수-1부서, 선택-2부서 이상)', '문의 516-254-0595', '성탄축하예배(12/24) 저녁 8시', '비밀번호를 잊으신 분은 문의하세요'])
    assert.equal(hide(t), t);
});
