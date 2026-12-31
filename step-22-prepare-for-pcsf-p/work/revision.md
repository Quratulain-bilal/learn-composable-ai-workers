# revision.md
## Plan (by weak objective)
- 4.3 Worker identity/budget (Mock A Q55 miss): re-read Step 8 key concepts; explain why worker needs own principal/address and budget enforcement in code.
- 6.5 Browser allow-list (Mock A Q68 miss): re-read Step 9 key concepts; explain allow-list limits destination, not action; submit still goes through authorize+approval.

## Explanations written without AI
- Objective 4.3 (Worker identity/budget):
  - Explanation: The worker must act under its own principal/address so records/messages show who acted (person vs worker). A shared inbox mixes actions. Budget is enforced in code before spend; prompts/dashboards do not stop overspend.
- Objective 6.5 (Browser allow-list):
  - Explanation: Allow-list controls where the browser may go. It does not make actions on an allowed page safe. Every submit/side effect is still an action checked by authorize and may require approval; page content is untrusted.
