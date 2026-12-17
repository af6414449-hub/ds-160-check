import test from 'node:test';
import assert from 'node:assert/strict';
import { addLinkedComment } from './linked-comments.js';
import { addPersonalComments } from './personal-comments.js';
import { addSchoolContactCheck } from './contact-checks.js';
import { addFriendsChecks } from './friends-cross-checks.js';

test('linked comments appear once per field, including combined fields', () => {
  const a = {}, b = {};
  addLinkedComment(a, b, 'left', 'right');
  addLinkedComment(a, b, 'left', 'right');
  addLinkedComment(a, a, 'same');
  assert.equal(a.comment, 'left\nsame');
  assert.equal(b.comment, 'right');
});

test('name and sex mismatch is visible on both fields', () => {
  const rows = [
    { question: 'Name Provided', answer: 'IVANOV, IVAN', section: 'Personal Information' },
    { question: 'Sex / Marital Status', answer: 'FEMALE, SINGLE', section: 'Personal Information' },
  ];
  addPersonalComments(rows);
  assert.match(rows[0].comment, /имя и пол/);
  assert.match(rows[1].comment, /имени и указанного пола/);
});

test('school contact mismatch is visible on trip and relationship', () => {
  const rows = [{ question: 'Purpose of Trip to the U.S. (1) / Specify', order: 0 },
    { question: 'Relationship to You', order: 3 }];
  const source = [{ question: 'Purpose of Trip to the U.S. (1)', answer: 'STUDENT', order: 0 },
    { question: 'Specify', answer: 'F1', order: 1 },
    { question: 'Contact Person Name in the U.S.', answer: 'DOE, JANE', order: 2 },
    { question: 'Relationship to You', answer: 'FRIEND', order: 3 }];
  addSchoolContactCheck(rows, source);
  assert.match(rows[0].comment, /F-1/);
  assert.match(rows[1].comment, /School Official/);
});

test('duplicate friend contacts are reported on the applicant and friend', () => {
  const rows = [{ question: 'Primary / Secondary / Work Phone Number', order: 1 },
    { question: "Friend's Contacts (1)", answer: '+79131234567', order: 5 }];
  const source = [{ question: 'Home Address', order: 0 },
    { question: 'Primary Phone Number', answer: '+79131234567', order: 1 },
    { question: 'Passport/Travel Document Type', order: 2 }];
  addFriendsChecks(rows, source);
  assert.match(rows[0].comment, /знакомого/);
  assert.match(rows[1].comment, /заявителя/);
});
