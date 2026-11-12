# MM School Management System — UAT User Feedback Template
**Stage 12: School User Acceptance Testing & Operational Feedback Form**

This standard form must be used by designated school testers, faculty, students, parents, and administrative staff during User Acceptance Testing (UAT). 

> [!IMPORTANT]
> **Data Privacy Notice:**
> Strictly use synthetic names, dummy admission numbers, and fictitious contact information. **Never enter real student names, genuine phone numbers, real Aadhaar/ID numbers, or real financial card/bank information** into this feedback sheet.

---

## 1. Tester Information

| Field | Tester Input |
|---|---|
| **Tester Name / ID** | *(e.g., UAT-Tester-03)* |
| **Testing Persona / Role** | `[ ]` School Administrator<br>`[ ]` Principal<br>`[ ]` Teacher<br>`[ ]` Student<br>`[ ]` Parent / Guardian<br>`[ ]` Finance Administrator (Accountant)<br>`[ ]` Librarian<br>`[ ]` Transport Administrator |
| **Device & Browser** | *(e.g., Desktop Chrome 128 / Windows 11 / Mobile Safari iOS 17)* |
| **Test Date & Time** | *(YYYY-MM-DD HH:MM)* |
| **Testing Environment** | Local Staging (`http://localhost:3000` / `http://localhost:8000`) |

---

## 2. Feature & Scenario Tested

| Field | Description |
|---|---|
| **Module** | *(e.g., Admissions, Attendance, Examinations, Fees & Finance, Library, Transport, Portal)* |
| **Sub-Feature / View** | *(e.g., Bulk Attendance Entry, Invoice Payment Receipt, Grade Sheet Generation)* |
| **Scenario ID** | *(e.g., UAT-ADM-01, UAT-ATT-02, UAT-EXAM-03, UAT-FEE-04, UAT-LIB-05, UAT-TRN-06)* |

---

## 3. Usability & Workflow Observations

### A. What Worked Well?
*Describe parts of the workflow that were intuitive, fast, clear, or well-structured.*
- 

### B. What Was Confusing or Unintuitive?
*Describe layout ambiguities, unclear labels, confusing validation messages, or unnecessary steps.*
- 

### C. What Failed or Produced an Error?
*Describe any functional bug, unexpected error message, 4xx/5xx code, or calculation mismatch.*
- 

### D. Suggested Improvements
*Provide practical recommendations for school operational efficiency.*
- 

---

## 4. Defect Classification & Severity (If Applicable)

Select the appropriate defect severity based on institutional operational impact:

- [ ] **Critical**: System crash, severe security vulnerability, data loss, or system-wide disruption preventing core operations.
- [ ] **High**: Major school workflow blocked (e.g., unable to enroll an admitted student, unable to collect fees, marks calculation incorrect) with no reasonable workaround.
- [ ] **Medium**: Feature functions with a non-blocking flaw, confusing error message, or significant usability hurdle that has an available workaround.
- [ ] **Low**: Minor cosmetic, visual alignment, label typo, or polish suggestion that does not prevent task completion.

---

## 5. Reproduction Steps & Evidence

1. **Step 1:** Log in as `[Role]` using credentials `[Username]`.
2. **Step 2:** Navigate to `[Navigation URL or Sidebar Link]`.
3. **Step 3:** Perform action: `[Describe button clicks, input fields filled]`.
4. **Step 4:** Observe outcome vs. expected outcome.

**Expected Outcome:**
> *What the school user expected to happen according to official school procedures.*

**Actual Outcome:**
> *What actually happened on the screen or in the API response.*

**Screenshots / Error Log Excerpts:**
```text
[Attach screenshot reference or copy non-sensitive error message/response payload here]
```

---

## 6. Tester Sign-Off

- **Tester Signature / Acceptance Status:** `[ ] ACCEPTED` / `[ ] ACCEPTED WITH MINOR COMMENTS` / `[ ] REJECTED`
- **Reviewed By (Lead QA / DevOps):**
- **Date Reviewed:**

