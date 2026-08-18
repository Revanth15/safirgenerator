import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from "firebase/firestore";

let environment;

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: "demo-safirgenerator",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, "comds/iti-user"), { role: "comd", status: "approved", units: ["ITI"] }),
      setDoc(doc(db, "comds/iti-admin"), { role: "admin", status: "approved", units: ["ITI"] }),
      setDoc(doc(db, "comds/non-iti"), { role: "comd", status: "approved", units: ["BMTC SCH 2"] }),
      setDoc(doc(db, "comds/pending"), { role: "comd", status: "pending", units: ["ITI"] }),
      setDoc(doc(db, "comds/new-user"), { role: "comd", status: "new", units: [] }),
      setDoc(doc(db, "incident_report_counters/ITI"), { current: 0 }),
      setDoc(doc(db, "incident_reports/BMTC SCH 2/reports/legacy-1"), { incidentNo: 1 }),
    ]);
  });
});

after(async () => environment?.cleanup());

test("approved ITI users can create and read ITI reports", async () => {
  const db = environment.authenticatedContext("iti-user").firestore();
  const report = doc(db, "incident_reports/ITI/reports/report-1");
  const batch = writeBatch(db);
  batch.update(doc(db, "incident_report_counters/ITI"), { current: 1 });
  batch.set(report, { incidentNo: 1 });
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDoc(report));
});

test("approved ITI users can delete reports but not the sequence counter", async () => {
  const db = environment.authenticatedContext("iti-user").firestore();
  await assertSucceeds(deleteDoc(doc(db, "incident_reports/ITI/reports/report-1")));
  await assertFails(deleteDoc(doc(db, "incident_report_counters/ITI")));
});

test("the incident counter can only advance by one", async () => {
  const db = environment.authenticatedContext("iti-user").firestore();
  await assertFails(updateDoc(doc(db, "incident_report_counters/ITI"), { current: 10 }));
  await assertSucceeds(updateDoc(doc(db, "incident_report_counters/ITI"), { current: 2 }));
});

test("non-ITI, pending and signed-out users cannot access ITI reports", async () => {
  const path = "incident_reports/ITI/reports/restricted";
  await assertFails(setDoc(doc(environment.authenticatedContext("non-iti").firestore(), path), { incidentNo: 2 }));
  await assertFails(setDoc(doc(environment.authenticatedContext("pending").firestore(), path), { incidentNo: 2 }));
  await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), path)));
});

test("only ITI admins can read legacy reports", async () => {
  const path = "incident_reports/BMTC SCH 2/reports/legacy-1";
  await assertSucceeds(getDoc(doc(environment.authenticatedContext("iti-admin").firestore(), path)));
  await assertFails(getDoc(doc(environment.authenticatedContext("iti-user").firestore(), path)));
  await assertFails(updateDoc(doc(environment.authenticatedContext("iti-admin").firestore(), path), { incidentNo: 3 }));
});

test("users can request ITI access but cannot approve or promote themselves", async () => {
  const db = environment.authenticatedContext("new-user").firestore();
  const account = doc(db, "comds/new-user");
  await assertSucceeds(updateDoc(account, { units: ["ITI"], status: "pending", requestedAt: new Date() }));
  await assertFails(updateDoc(account, { status: "approved" }));
  await assertFails(updateDoc(account, { role: "admin" }));
});

test("ITI admins can approve users", async () => {
  const db = environment.authenticatedContext("iti-admin").firestore();
  await assertSucceeds(updateDoc(doc(db, "comds/pending"), { status: "approved", approvedAt: new Date() }));
  const snapshot = await getDoc(doc(db, "comds/pending"));
  assert.equal(snapshot.data().status, "approved");
});
