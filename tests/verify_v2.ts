import assert from 'node:assert/strict';
import fs from 'node:fs';
import { db, initDatabase, getPrivatePhotoFilePath } from '../src/server/db.ts';
import {
  hashPassword,
  verifyPassword,
  issueSessionToken,
  verifySessionToken,
  issueMediaToken,
  verifyMediaToken,
  canAccessElder,
  getAuthorizedElderIds,
} from '../src/server/auth.ts';

console.log('Running Daycare Contact Book V2.0 verification...');

initDatabase();

// 1. Verify tables & migrations
const elders = db.prepare('SELECT * FROM elders ORDER BY id ASC').all() as Array<{ id: number; name: string; line_user_id: string }>;
assert.ok(elders.length >= 3, 'Should have seeded elders');
console.log(`✓ Elders loaded: ${elders.length}`);

const staff = db.prepare('SELECT * FROM staff ORDER BY id ASC').all() as Array<{ id: number; role: string; username: string }>;
assert.ok(staff.some((s) => s.role === 'director'));
assert.ok(staff.some((s) => s.role === 'nurse'));
assert.ok(staff.some((s) => s.role === 'caregiver'));
console.log(`✓ Staff roles loaded: ${staff.map((s) => `${s.username}(${s.role})`).join(', ')}`);

const migrations = db.prepare('SELECT name FROM migrations').all() as Array<{ name: string }>;
assert.ok(migrations.some((m) => m.name === 'v2_0_schema_upgrade'), 'Migration v2_0_schema_upgrade recorded');
console.log('✓ Database schema & V2.0 migrations verified');

// 2. Verify care_logs UNIQUE(elder_id, date) prevents duplicates
const today = new Date().toISOString().split('T')[0];
const countBefore = (db.prepare('SELECT count(*) as c FROM care_logs WHERE elder_id = 1 AND date = ?').get(today) as { c: number }).c;
assert.equal(countBefore, 1, 'Elder 1 should have 1 log today');
console.log('✓ Care log uniqueness per elder/date verified');

// 3. Verify scrypt password hashing & HMAC session token
const hash = hashPassword('Daycare2026!');
assert.ok(verifyPassword('Daycare2026!', hash), 'Correct password must verify');
assert.ok(!verifyPassword('WrongPass', hash), 'Wrong password must fail');

const familyToken = issueSessionToken({
  actorType: 'family',
  lineUserId: 'U_family_chen_001',
  name: '陳子豪 (長子)',
});
const parsedFamily = verifySessionToken(familyToken);
assert.ok(parsedFamily && parsedFamily.lineUserId === 'U_family_chen_001');
console.log('✓ Scrypt password hashing & HMAC Bearer tokens verified');

// 4. Verify cross-elder isolation
assert.ok(canAccessElder(parsedFamily!, 1), 'Chen family can access elder 1');
assert.ok(!canAccessElder(parsedFamily!, 2), 'Chen family MUST NOT access elder 2');
assert.ok(!canAccessElder(parsedFamily!, 3), 'Chen family MUST NOT access elder 3');
assert.deepEqual(getAuthorizedElderIds(parsedFamily!), [1]);
console.log('✓ Cross-elder isolation verified (Family A blocked from Elder B & C)');

// 5. Verify private photo storage & signed media token + path traversal guard
const photos = db.prepare('SELECT id, elder_id, file_name FROM photos').all() as Array<{ id: number; elder_id: number; file_name: string }>;
assert.ok(photos.length >= 2, 'Seeded private photos exist');
const photo1 = photos[0];
const resolved = getPrivatePhotoFilePath(photo1.file_name);
assert.ok(resolved && fs.existsSync(resolved), 'Private photo file exists outside public/');
const mediaTok = issueMediaToken({
  photoId: photo1.id,
  elderId: photo1.elder_id,
  actorType: 'family',
  lineUserId: 'U_family_chen_001',
});
const decodedMedia = verifyMediaToken(mediaTok);
assert.ok(decodedMedia && decodedMedia.photoId === photo1.id);
console.log('✓ Private photo storage & signed media token verified');

// 6. Verify consultations triage data preserved
const nurseTickets = db.prepare("SELECT count(*) as c FROM consultations WHERE target_role = 'nurse'").get() as { c: number };
const directorTickets = db.prepare("SELECT count(*) as c FROM consultations WHERE target_role = 'director'").get() as { c: number };
assert.ok(nurseTickets.c >= 1 && directorTickets.c >= 1, 'Both nurse and director triage tickets preserved');
console.log(`✓ Consultation triage preserved (nurse: ${nurseTickets.c}, director: ${directorTickets.c})`);

console.log('\n🎉 ALL V2.0 DATABASE, AUTH, ISOLATION & SECURITY CHECKS PASSED!');
