# LEARN Afghan proposal implementation

The integration branch combines the draft teacher dashboard (#21), attendance filters
(#20), and AFN ledger (#16). The teacher branch already includes the administration,
registries, attendance, branch approvals, reports, Task Log, and class register.
Migration filenames remain stable for installations that have already applied one of
the two independent 007 migrations.

| Proposal sections | Available on the integration branch | Remaining work |
| --- | --- | --- |
| 6–12, 27–31, 38 | Login, scoped administration, zone/branch and personnel registries, student registry, teacher account provisioning and one teacher dashboard | Approved organization records, student accounts and portal, fuller account administration and privacy review |
| 13–15 | Class register, subject assignment, enrollment, student/personnel attendance and teacher read access | Central subject catalog and teacher attendance recording |
| 16–21 | | Online exams, results and result cards, QR verification, digital certificates, notifications, internal messaging |
| 22 | AFN income and expense ledger | Payroll, approvals and finance exports |
| 23–25 | | Document management, library and online registration |
| 26, 37 | Branch aggregate reports and CSV, overview and navigation | Official Excel/PDF outputs, scheduled reports and live overview metrics |
| 32–33 | Transactional audit entries for supported changes | Scheduled backup, protected recovery and a verified restore |
| 34–36, 40 | HTML/CSS/JavaScript with PHP/MySQL, responsive screens and CI checks | System-wide Dari/Pashto language support and the team's full XAMPP acceptance |

Test on a disposable database using synthetic accounts. Verify permissions for super
admin, zone and branch admins, Finance staff and teachers in separate sessions. Local
JavaScript verification alone does not establish database or deployment readiness.
