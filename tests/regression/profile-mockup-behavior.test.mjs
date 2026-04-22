import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

const rootDir = process.cwd();
const scriptPath = path.join(rootDir, "site", "src", "js", "profile-mockup.js");
const scriptSource = fs.readFileSync(scriptPath, "utf8");

const context = {
  console,
  URL,
  window: {
    URL,
    localStorage: createStorage(),
    location: { search: "" },
    dispatchEvent() {},
    addEventListener() {},
  },
  document: {
    addEventListener() {},
    querySelector() {
      return null;
    },
  },
  CustomEvent: class FakeCustomEvent {
    constructor(type) {
      this.type = type;
    }
  },
};

vm.createContext(context);
vm.runInContext(scriptSource, context);

const api = context.window.SnappinQuizProfileMockup;
assert.equal(typeof api?.createMockAuth, "function", "mockup script should expose createMockAuth");
assert.equal(typeof api?.__test?.sanitizeAvatarUrl, "function", "mockup script should expose avatar URL sanitizer test hook");
assert.equal(typeof api?.__test?.sanitizeAvatarPreset, "function", "mockup script should expose avatar preset sanitizer test hook");
assert.equal(typeof api?.__test?.buildAvatarPresetDataUrl, "function", "mockup script should expose avatar preset data-url helper test hook");
assert.equal(typeof api?.__test?.loadAvatarImage, "function", "mockup script should expose avatar image loader test hook");
assert.equal(typeof api?.__test?.getLevelFromTotalXp, "function", "mockup script should expose level-from-xp helper");
assert.equal(typeof api?.__test?.getXpProgressWithinLevel, "function", "mockup script should expose xp progress helper");
assert.equal(typeof api?.__test?.getXpRequiredForNextLevel, "function", "mockup script should expose next-level requirement helper");
assert.equal(typeof api?.__test?.getRankFromLevel, "function", "mockup script should expose rank-by-level helper");
assert.equal(typeof api?.TEST_ACCOUNT?.email, "string", "mockup script should expose test account data");
assert.equal(typeof api?.ADMIN_ACCOUNT?.email, "string", "mockup script should expose mock admin account data");
assert.equal(typeof api?.ORG_ACCOUNT?.email, "string", "mockup script should expose mock organisation account data");
assert.equal("password" in api.TEST_ACCOUNT, false, "mockup API should not expose test-account password");
assert.equal("password" in api.ADMIN_ACCOUNT, false, "mockup API should not expose admin password");
assert.equal("password" in api.ORG_ACCOUNT, false, "mockup API should not expose organisation password");

assert.deepEqual(
  Array.from(api.__test.LEVEL_UP_XP_REQUIREMENTS || []),
  [
    100, 140, 180, 220, 260, 300, 340, 380, 420, 460,
    500, 540, 580, 620, 660, 700, 740, 780, 820, 860,
    900, 940, 980, 1020, 1060, 1100, 1140, 1180, 1220,
  ],
  "level-up XP requirements should match the defined progression table exactly"
);

const levelThresholds = Array.from(api.__test.LEVEL_UP_XP_REQUIREMENTS || []);
const xpAtLevelStart = (level) =>
  levelThresholds
    .slice(0, Math.max(0, level - 1))
    .reduce((sum, value) => sum + value, 0);

assert.equal(api.__test.getXpRequiredForNextLevel(1), 100, "level 1 should require 100 XP for level-up");
assert.equal(api.__test.getXpRequiredForNextLevel(2), 140, "level 2 should require 140 XP for level-up");
assert.equal(api.__test.getXpRequiredForNextLevel(30), 1220, "level 30 should use the capped fallback requirement");
assert.equal(api.__test.getXpRequiredForNextLevel(31), 1220, "levels above 30 should stay on a stable fallback requirement");

assert.equal(api.__test.getLevelFromTotalXp(0), 1, "0 XP should map to level 1");
assert.equal(api.__test.getLevelFromTotalXp(99), 1, "just below first threshold should stay level 1");
assert.equal(api.__test.getLevelFromTotalXp(100), 2, "exact first threshold should level up to 2");
assert.equal(api.__test.getLevelFromTotalXp(239), 2, "just below second threshold should stay level 2");
assert.equal(api.__test.getLevelFromTotalXp(240), 3, "exact second threshold cumulative XP should level up to 3");
assert.equal(api.__test.getLevelFromTotalXp(xpAtLevelStart(30)), 30, "cumulative XP at level 30 start should map to level 30");
assert.equal(api.__test.getLevelFromTotalXp(xpAtLevelStart(30) + 1219), 30, "just below level 31 threshold should stay level 30");
assert.equal(api.__test.getLevelFromTotalXp(xpAtLevelStart(30) + 1220), 30, "XP progression should remain capped at level 30 until future scaling is added");

assert.equal(api.__test.getRankFromLevel(1), "Rookie", "level 1 should map to Rookie");
assert.equal(api.__test.getRankFromLevel(4), "Rookie", "level 4 should map to Rookie");
assert.equal(api.__test.getRankFromLevel(5), "Scout", "level 5 should map to Scout");
assert.equal(api.__test.getRankFromLevel(9), "Scout", "level 9 should map to Scout");
assert.equal(api.__test.getRankFromLevel(10), "Analyst", "level 10 should map to Analyst");
assert.equal(api.__test.getRankFromLevel(14), "Analyst", "level 14 should map to Analyst");
assert.equal(api.__test.getRankFromLevel(15), "Defender", "level 15 should map to Defender");
assert.equal(api.__test.getRankFromLevel(19), "Defender", "level 19 should map to Defender");
assert.equal(api.__test.getRankFromLevel(20), "Specialist", "level 20 should map to Specialist");
assert.equal(api.__test.getRankFromLevel(24), "Specialist", "level 24 should map to Specialist");
assert.equal(api.__test.getRankFromLevel(25), "Guardian", "level 25 should map to Guardian");
assert.equal(api.__test.getRankFromLevel(29), "Guardian", "level 29 should map to Guardian");
assert.equal(api.__test.getRankFromLevel(30), "Security Champion", "level 30 should map to Security Champion");
assert.equal(api.__test.getRankFromLevel(99), "Security Champion", "levels above 30 should keep Security Champion rank");

const progressAtLevel1Start = api.__test.getXpProgressWithinLevel(0);
assert.equal(progressAtLevel1Start.level, 1, "XP progress should initialize at level 1");
assert.equal(progressAtLevel1Start.currentXp, 0, "XP progress should initialize with zero current XP");
assert.equal(progressAtLevel1Start.xpRequired, 100, "XP progress should expose level-1 requirement");
assert.equal(progressAtLevel1Start.nextLevel, 2, "XP progress should expose next level correctly at level 1");
assert.equal(progressAtLevel1Start.progressPercent, 0, "XP progress should initialize at 0 percent");

const progressAtLevel2Start = api.__test.getXpProgressWithinLevel(100);
assert.equal(progressAtLevel2Start.level, 2, "XP progress should level up exactly at threshold");
assert.equal(progressAtLevel2Start.currentXp, 0, "XP progress should reset current XP on level-up");
assert.equal(progressAtLevel2Start.xpRequired, 140, "XP progress should expose the level-2 requirement");
assert.equal(progressAtLevel2Start.nextLevel, 3, "XP progress should expose next level correctly after level-up");
assert.equal(progressAtLevel2Start.progressPercent, 0, "XP progress should reset percent on level-up");

const progressBeforeLevel3 = api.__test.getXpProgressWithinLevel(239);
assert.equal(progressBeforeLevel3.level, 2, "XP progress should stay in level 2 just below the threshold");
assert.equal(progressBeforeLevel3.currentXp, 139, "XP progress should report XP inside the active level");
assert.equal(progressBeforeLevel3.xpRequired, 140, "XP progress should keep the active requirement below threshold");
assert.equal(progressBeforeLevel3.nextLevel, 3, "XP progress should keep next level label stable below threshold");
assert.equal(progressBeforeLevel3.progressPercent, 99, "XP progress should report rounded percentage below threshold");

const progressBeyondLevelCap = api.__test.getXpProgressWithinLevel(xpAtLevelStart(30) + 1220 + 5000);
assert.equal(progressBeyondLevelCap.level, 30, "XP progress should remain capped at level 30");
assert.equal(progressBeyondLevelCap.currentXp, 1220, "XP progress should clamp current XP at the fallback requirement");
assert.equal(progressBeyondLevelCap.xpRequired, 1220, "XP progress should keep stable fallback requirement beyond level 30");
assert.equal(progressBeyondLevelCap.nextLevel, 31, "XP progress should keep a stable next-level label beyond level 30");
assert.equal(progressBeyondLevelCap.progressPercent, 100, "XP progress should cap progress at 100 percent beyond level 30");

assert.equal(
  api.__test.sanitizeAvatarUrl("https://cdn.snappinquiz.example/avatar.png"),
  "https://cdn.snappinquiz.example/avatar.png",
  "avatar sanitizer should allow https URLs"
);
assert.equal(
  api.__test.sanitizeAvatarUrl("http://cdn.snappinquiz.example/avatar.png"),
  "",
  "avatar sanitizer should reject non-https URLs"
);
assert.equal(
  api.__test.sanitizeAvatarUrl("https://localhost/avatar.png"),
  "",
  "avatar sanitizer should reject localhost URLs"
);
assert.equal(
  api.__test.sanitizeAvatarUrl("https://192.168.0.42/avatar.png"),
  "",
  "avatar sanitizer should reject private-network URLs"
);
assert.equal(
  api.__test.sanitizeAvatarPreset("pixel-owl"),
  "pixel-owl",
  "avatar preset sanitizer should allow supported preset ids"
);
assert.equal(
  api.__test.sanitizeAvatarPreset("unknown-preset"),
  "",
  "avatar preset sanitizer should reject unsupported preset ids"
);
assert.match(
  api.__test.buildAvatarPresetDataUrl("retro-bot"),
  /^data:image\/svg\+xml,/,
  "avatar preset helper should return an inline SVG data URL"
);

class FakeImage {
  set src(value) {
    this._src = value;
    if (value.includes("ok")) {
      this.onload?.();
      return;
    }
    this.onerror?.();
  }
}

let loadCount = 0;
let errorCount = 0;
api.__test.loadAvatarImage(
  "https://cdn.snappinquiz.example/avatar-ok.png",
  () => {
    loadCount += 1;
  },
  () => {
    errorCount += 1;
  },
  FakeImage
);
assert.equal(loadCount, 1, "avatar image loader should call onLoad for successful probes");
assert.equal(errorCount, 0, "avatar image loader should not call onError on successful probes");

api.__test.loadAvatarImage(
  "https://cdn.snappinquiz.example/avatar-fail.png",
  () => {
    loadCount += 1;
  },
  () => {
    errorCount += 1;
  },
  FakeImage
);
assert.equal(loadCount, 1, "avatar image loader should not call onLoad on failed probes");
assert.equal(errorCount, 1, "avatar image loader should call onError on failed probes");

const storage = createStorage();
const auth = api.createMockAuth(storage);

assert.equal(auth.isLoggedIn(), false, "mock auth should start logged out");
assert.equal(auth.getRole(), "guest", "mock auth should report guest role when logged out");
assert.equal(auth.getAccount().email, "test@snappinquiz.local", "mock auth should default to the predefined test account");
assert.equal("password" in auth.getAccount(), false, "mock auth should not expose password via account payload");

let result = auth.updateProfile({
  name: "Should Fail",
  email: "blocked@snappinquiz.local",
  avatarUrl: "",
  password: "",
  confirmPassword: "",
});
assert.equal(result.ok, false, "profile update should require a logged-in session");
assert.equal(result.error, "not_logged_in", "profile update should return a stable not-logged-in error code");

result = auth.login({ email: "wrong@example.com", password: "invalid" });
assert.equal(result.ok, false, "login should reject invalid credentials");

result = auth.login({
  email: api.TEST_ACCOUNT.email,
  password: "Test1234!",
});
assert.equal(result.ok, true, "login should accept test-account credentials");
assert.equal(auth.isLoggedIn(), true, "successful login should set mock session state");
assert.equal(auth.isAdmin(), false, "default test account login should not be admin");
assert.equal(auth.getRole(), "user", "default test account should set user role");

result = auth.updateProfile({
  name: "Updated Tester",
  email: "updated@snappinquiz.local",
  avatarPreset: "retro-bot",
  password: "NewPassword1",
  confirmPassword: "NewPassword1",
});
assert.equal(result.ok, true, "profile update should persist valid profile data");
assert.equal(auth.getAccount().email, "updated@snappinquiz.local", "profile update should update the stored account email");
assert.equal(auth.getAccount().avatarPreset, "retro-bot", "profile update should persist selected avatar preset");
assert.equal(storage.getItem("snappinquiz-mock-account").includes("password"), false, "mock account storage should not persist password values");
const storedAfterPresetUpdate = JSON.parse(storage.getItem("snappinquiz-mock-account"));
assert.equal(
  storedAfterPresetUpdate.avatarUrl,
  "",
  "profile update should clear legacy avatar URLs when preset-based settings are saved"
);

const legacyAvatarStorage = createStorage();
legacyAvatarStorage.setItem(
  "snappinquiz-mock-account",
  JSON.stringify({
    name: "Legacy Avatar User",
    email: "legacy@snappinquiz.local",
    avatarUrl: "https://cdn.snappinquiz.example/legacy-avatar.png",
    avatarPreset: "",
  })
);
const legacyAvatarAuth = api.createMockAuth(legacyAvatarStorage);
result = legacyAvatarAuth.login({
  email: "legacy@snappinquiz.local",
  password: "Test1234!",
});
assert.equal(result.ok, true, "legacy account should be able to log in with the mock runtime password");
result = legacyAvatarAuth.updateProfile({
  name: "Legacy Avatar User",
  email: "legacy@snappinquiz.local",
  avatarUrl: "",
  avatarPreset: "",
  password: "",
  confirmPassword: "",
});
assert.equal(result.ok, true, "legacy avatar account profile update should succeed");
assert.equal(
  legacyAvatarAuth.getAccount().avatarUrl,
  "",
  "profile update should allow clearing previously stored avatar URLs"
);

result = auth.signup({
  name: "New Signup",
  email: "signup@snappinquiz.local",
  password: "SignupPass1",
  confirmPassword: "Mismatch",
});
assert.equal(result.ok, false, "signup should reject password mismatch");

auth.resetTestAccount();
assert.equal(auth.getAccount().email, "test@snappinquiz.local", "reset should restore the default test account");
assert.equal(auth.isLoggedIn(), false, "reset should clear mock session state");
assert.equal(auth.getRole(), "guest", "reset should clear mock session role");
assert.equal(storage.getItem("snappinquiz-mock-account").includes("password"), false, "reset should preserve password-free account storage");

result = auth.login({
  email: api.ADMIN_ACCOUNT.email,
  password: "Admin1234!",
});
assert.equal(result.ok, true, "login should accept admin mock credentials");
assert.equal(result.role, "admin", "admin login should return an explicit admin role");
assert.equal(auth.isAdmin(), true, "admin credentials should set admin role");
assert.equal(auth.getRole(), "admin", "admin credentials should persist admin role");
const dashboardData = auth.getAdminDashboardData();
assert.ok(Array.isArray(dashboardData?.users), "admin role should receive dashboard users");
assert.ok(Array.isArray(dashboardData?.courses), "admin role should receive dashboard courses");
assert.equal(dashboardData.users.length > 0, true, "dashboard should include mock users");
assert.equal(dashboardData.courses.length > 0, true, "dashboard should include mock courses");
const initialUserCount = dashboardData.users.length;
assert.equal(initialUserCount >= 12, true, "dashboard should seed a realistic number of organization user accounts for list/lazy-load scenarios");
const firstUser = dashboardData.users[0];
result = auth.updateAdminEnrollment({
  userId: firstUser.id,
  courseName: dashboardData.courses[0],
  enrolled: false,
});
assert.equal(result.ok, true, "admin should be able to remove a user enrollment");
const afterEnrollmentUpdate = auth.getAdminDashboardData().users.find((user) => user.id === firstUser.id);
assert.equal(afterEnrollmentUpdate.enrolledCourses.includes(dashboardData.courses[0]), false, "enrollment toggle should persist in admin dashboard state");
result = auth.createAdminUser({
  name: "New Team User",
  email: "new.user@acme.local",
  role: "moderator",
  active: true,
});
assert.equal(result.ok, true, "admin should be able to create users in dashboard state");
assert.equal(result.user.role, "moderator", "creating admin user should persist the selected role");
assert.equal(auth.getAdminDashboardData().users.length, initialUserCount + 1, "creating admin user should increase user count");
result = auth.updateAdminUserRole({ userId: result.user.id, role: "team_leader" });
assert.equal(result.ok, true, "admin should be able to update a user role in dashboard state");
assert.equal(result.user.role, "team_leader", "updating admin role should persist the normalized role");
result = auth.deleteAdminUser(result.user.id);
assert.equal(result.ok, true, "admin should be able to delete users in dashboard state");
assert.equal(auth.getAdminDashboardData().users.length, initialUserCount, "deleting admin user should restore previous user count");
const teamLoginCandidates = auth.getLoginTestUsers();
assert.equal(Array.isArray(teamLoginCandidates), true, "auth API should expose team test users for login");
assert.equal(teamLoginCandidates.length > 0, true, "team test users list should not be empty");
auth.logout();
result = auth.login({
  email: teamLoginCandidates[0].email,
  password: teamLoginCandidates[0].password,
});
assert.equal(result.ok, true, "active dashboard users should be able to authenticate with team test credentials");
assert.equal(["user", "moderator", "team_leader"].includes(result.role), true, "team login should return a supported role");
auth.logout();
result = auth.login({
  email: api.ADMIN_ACCOUNT.email,
  password: "Admin1234!",
});
assert.equal(result.ok, true, "admin should still be able to re-login after team user login checks");

const teamLeaderStorage = createStorage();
teamLeaderStorage.setItem("snappinquiz-mock-session", "1");
teamLeaderStorage.setItem("snappinquiz-mock-role", "team_leader");
teamLeaderStorage.setItem("snappinquiz-mock-user-id", "u1");
teamLeaderStorage.setItem(
  "snappinquiz-mock-account",
  JSON.stringify({ name: "Anna M.", email: "anna.m@acme.local", avatarUrl: "", avatarPreset: "" })
);
const teamLeaderAuth = api.createMockAuth(teamLeaderStorage);
assert.equal(teamLeaderAuth.hasAdminDashboardAccess(), true, "team leader role should be allowed to access admin dashboard data");
assert.equal(teamLeaderAuth.hasAdminPermission("manage_roles"), false, "team leader role should not receive global role-management permissions");
const teamLeaderData = teamLeaderAuth.getAdminDashboardData();
assert.ok(Array.isArray(teamLeaderData?.users), "team leader dashboard data should expose users");
assert.equal(teamLeaderData.users.length > 0, true, "team leader dashboard data should include own team members");
assert.equal(
  teamLeaderData.users.every((entry) => entry.teamName === "Incident Response"),
  true,
  "team leader dashboard data should stay scoped to the leader's own team"
);
result = teamLeaderAuth.updateAdminEnrollment({
  userId: teamLeaderData.users[0].id,
  courseName: teamLeaderData.courses[0],
  enrolled: true,
});
assert.equal(result.ok, true, "team leader role should be allowed to manage enrollments");
result = teamLeaderAuth.updateAdminEnrollment({
  userId: "u5",
  courseName: teamLeaderData.courses[0],
  enrolled: true,
});
assert.equal(result.ok, false, "team leader role should not be allowed to manage enrollments outside own team");
assert.equal(result.error, "forbidden", "cross-team enrollment updates should fail with forbidden");
result = teamLeaderAuth.createAdminUser({
  name: "Forbidden Creator",
  email: "forbidden.creator@acme.local",
  role: "user",
  active: true,
});
assert.equal(result.ok, false, "team leader role should not be allowed to create users");
assert.equal(result.error, "forbidden", "team leader create-user attempts should fail with forbidden");
result = teamLeaderAuth.updateAdminUserRole({ userId: teamLeaderData.users[0].id, role: "team_leader" });
assert.equal(result.ok, false, "team leader role should not be allowed to assign team-leader role");
assert.equal(result.error, "forbidden", "team leader role escalation attempts should fail with forbidden");
teamLeaderStorage.setItem(
  "snappinquiz-mock-enrollment-requests",
  JSON.stringify([
    {
      id: "r-foreign",
      userId: "u5",
      userName: "Emre T.",
      userEmail: "emre.t@acme.local",
      courseName: "DSGVO Compliance",
      courseSlug: "dsgvo-compliance",
      status: "pending",
      createdAt: new Date().toISOString(),
      resolvedAt: "",
    },
  ])
);
result = teamLeaderAuth.resolveAdminEnrollmentRequest({ requestId: "r-foreign", approve: true });
assert.equal(result.ok, false, "team leader role should not resolve requests from outside own team");
assert.equal(result.error, "forbidden", "cross-team request resolution should fail with forbidden");

const moderatorStorage = createStorage();
moderatorStorage.setItem("snappinquiz-mock-session", "1");
moderatorStorage.setItem("snappinquiz-mock-role", "moderator");
moderatorStorage.setItem("snappinquiz-mock-user-id", "u2");
moderatorStorage.setItem(
  "snappinquiz-mock-account",
  JSON.stringify({ name: "Ben K.", email: "ben.k@acme.local", avatarUrl: "", avatarPreset: "" })
);
const moderatorAuth = api.createMockAuth(moderatorStorage);
assert.equal(moderatorAuth.hasAdminDashboardAccess(), true, "moderator role should be allowed to access admin dashboard data");
const moderatorData = moderatorAuth.getAdminDashboardData();
assert.equal(
  moderatorData.users.every((entry) => entry.teamName === "Incident Response"),
  true,
  "moderator dashboard data should stay scoped to the moderator team"
);
result = moderatorAuth.updateAdminEnrollment({
  userId: moderatorData.users[0].id,
  courseName: moderatorData.courses[0],
  enrolled: false,
});
assert.equal(result.ok, true, "moderator role should be allowed to manage enrollments");
result = moderatorAuth.updateAdminUserRole({ userId: moderatorData.users[0].id, role: "user" });
assert.equal(result.ok, false, "moderator role should not be allowed to manage user roles");
assert.equal(result.error, "forbidden", "moderator role updates should fail with forbidden");

const plainUserStorage = createStorage();
plainUserStorage.setItem("snappinquiz-mock-session", "1");
plainUserStorage.setItem("snappinquiz-mock-role", "user");
plainUserStorage.setItem(
  "snappinquiz-mock-account",
  JSON.stringify({ name: "Chris R.", email: "chris.r@acme.local", avatarUrl: "", avatarPreset: "" })
);
const plainUserAuth = api.createMockAuth(plainUserStorage);
assert.equal(plainUserAuth.hasAdminDashboardAccess(), false, "plain user role should not be allowed to access admin dashboard data");
assert.equal(plainUserAuth.getAdminDashboardData(), null, "plain user role should not receive admin dashboard data");
result = plainUserAuth.requestCourseEnrollment({ courseSlug: "social-engineering-abwehr" });
assert.equal(result.ok, true, "plain enrolled-eligible users should be able to request course enrollment");
result = plainUserAuth.requestCourseEnrollment({ courseSlug: "social-engineering-abwehr" });
assert.equal(result.ok, false, "duplicate pending enrollment requests should be rejected");
assert.equal(result.error, "request_exists", "duplicate requests should return request_exists");

const inactiveUserStorage = createStorage();
inactiveUserStorage.setItem("snappinquiz-mock-session", "1");
inactiveUserStorage.setItem("snappinquiz-mock-role", "user");
inactiveUserStorage.setItem("snappinquiz-mock-user-id", "u4");
inactiveUserStorage.setItem(
  "snappinquiz-mock-account",
  JSON.stringify({ name: "Daria S.", email: "daria.s@acme.local", avatarUrl: "", avatarPreset: "" })
);
const inactiveUserAuth = api.createMockAuth(inactiveUserStorage);
result = inactiveUserAuth.requestCourseEnrollment({ courseSlug: "it-sicherheit-grundlagen" });
assert.equal(result.ok, false, "inactive users should not be allowed to request enrollments");
assert.equal(result.error, "inactive_user", "inactive enrollment requests should return inactive_user");

plainUserStorage.setItem("snappinquiz-mock-role", "admin");
const adminOnRequestStorage = api.createMockAuth(plainUserStorage);
const afterRequestAdmin = adminOnRequestStorage.getAdminEnrollmentRequests();
assert.equal(afterRequestAdmin.length > 0, true, "admin should be able to read pending enrollment requests");
const pendingRequest = afterRequestAdmin.find((entry) => entry.status === "pending");
assert.ok(pendingRequest, "pending enrollment request should be available for resolution");
result = adminOnRequestStorage.resolveAdminEnrollmentRequest({ requestId: pendingRequest.id, approve: true });
assert.equal(result.ok, true, "admin should be able to approve pending enrollment requests");
const afterApproveUsers = adminOnRequestStorage.getAdminDashboardData().users;
const approvedUser = afterApproveUsers.find((entry) => entry.id === pendingRequest.userId);
assert.equal(
  approvedUser?.enrolledCourses.includes(pendingRequest.courseName),
  true,
  "approved enrollment requests should enroll the target user into the requested course"
);

const malformedStorage = createStorage();
malformedStorage.setItem("snappinquiz-mock-session", "1");
malformedStorage.setItem("snappinquiz-mock-role", "admin");
malformedStorage.setItem(
  "snappinquiz-mock-admin-users",
  JSON.stringify([null, "invalid", 42, { id: "", name: "", email: "", certificates: "bad", enrolledCourses: null }])
);
const malformedAuth = api.createMockAuth(malformedStorage);
const malformedData = malformedAuth.getAdminDashboardData();
assert.ok(Array.isArray(malformedData?.users), "malformed admin storage should still resolve to a user list");
assert.equal(malformedData.users.length > 0, true, "malformed entries should be sanitized instead of crashing");
assert.equal(typeof malformedData.users[0].id, "string", "sanitized admin users should always have string ids");
assert.ok(Array.isArray(malformedData.users[0].certificates), "sanitized admin users should normalize certificates arrays");
assert.ok(Array.isArray(malformedData.users[0].enrolledCourses), "sanitized admin users should normalize enrollment arrays");

result = auth.updateProfile({
  name: "Blocked Admin Change",
  email: api.ADMIN_ACCOUNT.email,
  avatarUrl: "",
  password: "",
  confirmPassword: "",
});
assert.equal(result.ok, false, "admin mock profile should stay read-only");
assert.equal(result.error, "admin_profile_locked", "admin profile updates should return a stable locked error");

console.log("Profile mockup behavior checks passed.");
