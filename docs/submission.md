# Submission checklist

**Deadline supplied by the applicant: 13 December 2026, 10:00 PM IST.** Use a public GitHub repository link or a Git bundle as permitted by the assessment. The ZIP is convenient for local review and preserves the original Git history.

## Included and verified during development

- Fresh repository with real chronological commits, descriptive red/green/refactor history and AI co-author trailers.
- Eleven API routes, customer and administrator roles, schema, migrations, seed, frontend, API reference, Windows setup and deployment guide.
- Database-backed checks for overbooking and duplicate cancellation, immutable price snapshots, and preserving tickets when an event is removed.
- Actual local regression test output, JUnit results, coverage
  summary, browsable HTML coverage and dependency audit reports
  from the upgraded application.
- Manual browser regression evidence and screenshots captured
  from a running application.
- Final clean-clone verification of the upgraded version is
  required before submission.

- CI/CD workflow with local static validation and a local run of the build, migration and test commands.
- The applicant-supplied planning chat URL in `prompts/chatgpt-planning.txt`.

## Complete before sending

1. Extract the ZIP as a folder or clone the bundle. In the repository, run `git status`, `git fsck --full` and `git log --reverse --format=full`. A GitHub browser upload of loose files creates a new history. To publish the project, push the existing repository.
2. Follow the README on your own Windows machine. Try buying the last available seat, cancelling twice and editing an event's price after booking. Look through the tests and screenshots, and review the AI usage description. Be ready to explain what you verified yourself.
3. Add the exact original export or a working public share URL for **this active EventSphere development conversation**. Include every additional assessment-related session. Confirm that every URL, including the supplied planning link, opens when signed out. Check shared material for credentials and personal information as permitted by the assessment. Do not replace any transcript with a summary.
4. Commit the original evidence. For an AI-assisted commit, include the required trailer after two empty lines. Here is a PowerShell example, executed from the repository after the original records have been saved.

   ```powershell
   git add prompts
   @'
   docs: include original assessment AI conversations


   Co-authored-by: ChatGPT <AI@users.noreply.github.com>
   '@ | git -c commit.cleanup=verbatim commit -F -
   git status
   ```

5. Recreate the bundle **after** committing the final conversation. Keep the export file outside the repo. Verify it, then clone it to another folder to confirm that `prompts/` and all commits are present.

   ```powershell
   git bundle create ..\Balaji-G-S.bundle --all
   git bundle verify ..\Balaji-G-S.bundle
   git clone ..\Balaji-G-S.bundle ..\EventSphere-review
   ```

6. Submit the verified Git bundle or GitHub repository URL through Incubyte's official assessment submission channel. Confirm that the reviewers have access to the repository.

### Current submission status — 12 December 2026

- GitHub repository: https://github.com/balajigs08/EventSphere
- Live application: https://eventsphere-j8e0.onrender.com/
- GitHub Actions CI/CD: https://github.com/balajigs08/EventSphere/actions/runs/48978402570
- Automated testing: 31 tests passed.
- Line coverage: 90.63%.
- Hosted CI/CD verification: Passed.
- Production deployment: Successful.
- Post-deployment database persistence: Verified.
- Original AI conversation links: Added to the prompts directory.

Final AI conversation review, credential security verification, repository accessibility and final bundle generation must be completed before submission.

No assessment submission has been sent to Incubyte yet.