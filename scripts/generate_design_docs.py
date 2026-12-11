from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
catalog=json.loads((ROOT/'design-system/screen-catalog.json').read_text())
_defaults = catalog.pop("defaults", {})
for _screen in catalog["screens"]:
    for _k, _v in _defaults.items():
        _screen.setdefault(_k, _v)
components=[
("BrandMark","brand","wordmark","icon + wordmark","default, inverse, compact","The mark is decorative; the adjacent product name remains readable.","A1"),
("Button","action","button","label + optional icon","primary, secondary, ghost, danger, lime, dark","The verb names the outcome. Destructive actions never use the primary lime style.","A3"),
("IconButton","action","button","icon only","default, danger","Accessible name is mandatory; tooltips do not replace labels.","D2"),
("Card","container","region","header, body, footer","default, elevated, interactive","Cards group a single decision or subject; avoid nested interactive cards.","C1"),
("Badge","status","status","label","neutral, purple, green, amber, red, dark","Color never carries meaning alone; include text.","C2"),
("Avatar","identity","image","initials or image","sm, md, lg, xl","Initials provide a stable fallback when media fails.","C3"),
("Input","input","textbox","label, control, hint, error","default, invalid, disabled","The label is visible; placeholder is never the only label.","A3"),
("Textarea","input","textbox","label, control, hint, error","default, invalid, disabled","Long copy accepts line breaks and grows within a bounded height.","F2"),
("Select","input","combobox","label, control, options","default, invalid, disabled","Native select preserves platform accessibility and mobile behavior.","F4"),
("Field","input","group","label, control, hint, error","default, required","Errors use aria-describedby and appear beside the relevant control.","A3"),
("Switch","input","switch","track, thumb, label","on, off, disabled","The visible state and aria-checked must stay synchronized.","H2"),
("Checkbox","input","checkbox","box, label","checked, unchecked, mixed, disabled","The entire label area is clickable without nesting another control.","A3"),
("Divider","layout","separator","line","horizontal","Separators clarify grouping but never replace headings.","C1"),
("Progress","status","progressbar","track, fill, value","determinate, indeterminate","Include a text value because color and width alone are insufficient.","D1"),
("Modal","overlay","dialog","header, body, footer","sm, md, lg, xl","Focus enters the dialog, is trapped, and returns to the trigger.","J1"),
("ConfirmDialog","overlay","alertdialog","title, consequence, actions","default, destructive","The confirm label names the consequence, not merely OK.","D5"),
("Drawer","overlay","complementary","header, body","left, right","Escape closes; focus and scroll are restored to the underlying page.","C7"),
("Toast","feedback","status","icon, message, action","success, error, info","Announce politely; errors use assertive status when action is needed.","J6"),
("Alert","feedback","alert","icon, title, body, action","info, success, warning, error","Persistent messages explain consequence and recovery.","B6"),
("EmptyState","feedback","region","icon, title, body, action","default","Empty copy explains why and offers one useful next action.","C2"),
("ErrorState","feedback","region","icon, title, body, retry","default","Never blame the user or expose internal diagnostics.","Q2"),
("Skeleton","feedback","status","shape placeholder","default","Match final layout dimensions to prevent content shift.","Q7"),
("DataTable","data","table","columns, rows, pagination","default, compact, empty","Use semantic table markup; actions remain keyboard accessible.","C3"),
("DefinitionList","data","list","term, value pairs","default","Values wrap without breaking IDs or email addresses.","M4"),
("StatCard","data","region","label, value, caption, trend","default","One metric per card; caption defines scope and time window.","C1"),
("Tabs","navigation","tablist","tab list, panels","default","Arrow-key navigation follows the ARIA tabs pattern.","C2"),
("Breadcrumbs","navigation","navigation","ancestor links, current","default","Current page is not a link; ancestors use real routes.","D1"),
("PageHeader","navigation","heading","eyebrow, title, description, actions","default","One H1 per page; actions remain available at narrow widths.","C1"),
("Pagination","navigation","navigation","previous, pages, next","default","Current page uses aria-current and adjacent controls have labels.","C3"),
("WorkspaceShell","layout","landmark","sidebar, topbar, content","desktop, tablet, mobile","Skip link bypasses repeated navigation; mobile drawer traps focus.","C1"),
("PublicHeader","layout","banner","brand, navigation, action","default","Public navigation never exposes organizer-only controls.","D7"),
("PublicFooter","layout","contentinfo","links, contact","default","Contact and legal information remain available without scrolling traps.","D7"),
("EventCard","domain","article","cover, date, status, metrics, action","default","The whole card links to a single destination without nested links.","C2"),
("EventShell","domain","region","hero, tabs, content","default","The current tab is reflected in the URL and aria-selected state.","D1"),
("SectionList","builder","list","ordered section rows","default","Up/down controls are labeled by section and direction.","F6"),
("LivePreview","builder","region","preview frame, device label","desktop, mobile","Preview is labeled as non-interactive unless controls are wired.","F6"),
("FieldBuilderList","builder","list","field rows, controls","default","Changing field type never silently discards existing answers.","F10"),
("TicketChoice","registration","radiogroup","ticket details, radio","default, sold out, selected","Sold-out options are disabled with a visible reason.","G1"),
("RegisterCard","registration","region","summary, ticket list, action","open, closed","The primary action reflects capacity and registration window state.","D7"),
("RegistrationForm","registration","form","dynamic fields, consent, submit","default, invalid, submitting","Server and browser validation use identical field rules.","G1"),
("TicketStub","registration","article","event, attendee, ID, QR","default","The QR has a textual fallback and the registration ID is readable.","G4"),
("QRCode","registration","img","code image, fallback","default","The payload is opaque; personal data is not embedded.","G4"),
("ActivityList","domain","list","avatar, title, metadata","default","Newest activity appears first and timestamps have accessible labels.","C1"),
("BarChart","data","img","axes, bars, labels","default","Provide a table or text summary of the chart values.","C4"),
("Timeline","domain","list","time, title, description","default","Times are text, not only positioned graphics.","D8"),
("Accordion","navigation","region","summary, panel","single, multiple","Expanded state is announced; content remains in the accessibility tree.","D12"),
("UploadZone","input","group","drop area, file input, progress","empty, uploading, success, error","Keyboard activation opens the file picker; accepted types are documented.","F3"),
("CoachMark","guidance","dialog","anchor, copy, controls","default","Guidance is dismissible and never blocks the underlying task.","J8"),
("AgentOrb","future","status","orb, activity label","idle, thinking, waiting approval","Future-only component; never implies autonomous action without consent.","R1"),
("MotionPrimitive","motion","generic","motion wrapper","reveal, seal, curtain","All variants provide an immediate reduced-motion fallback.","V1")]
registry=[]
for name,category,role,anatomy,variants,rule,example in components:
 registry.append({"name":name,"category":category,"role":role,"anatomy":anatomy.split(", "),"variants":variants.split(", "),"rule":rule,"exampleScreen":example,"provenance":"SHARED","status":"IMPLEMENTED" if name not in ["CoachMark","AgentOrb","LineChart"] else "FUTURE","tokens":["color.accent","space.4","radius.lg","motion.reveal"],"file":f"src/components/**/{name.lower()}.tsx"})
(ROOT/'design-system/component-registry.json').write_text(json.dumps(registry,indent=2))
# Expanded machine-readable component contracts.
contracts=[]
for name,category,role,anatomy,variants,rule,example in components:
 contracts.append({
  "name":name,"category":category,"ariaRole":role,"provenance":"SHARED",
  "purpose":f"Provide a consistent {category} primitive for {example} and related screens.",
  "variants":variants.split(", "),"anatomy":anatomy.split(", "),"states":["default","hover","focus-visible","pressed","disabled","loading","invalid","reduced-motion"],
  "rule":rule,"exampleScreen":example,
  "keyboard":{"tab":"Focusable controls appear in DOM order.","enter":"Activates the primary action.","space":"Activates buttons, switches, and checkboxes.","escape":"Closes temporary surfaces.","arrows":"Move within composite widgets."},
  "pointer":{"hover":"Subtle border or background change; no essential information appears only on hover.","press":"Scale no lower than 0.985 and settle within 220ms.","target":"Minimum 44 by 44 CSS pixels."},
  "tokens":{"color":["--accent","--accent-soft","--ink-900","--muted","--line"],"space":["1","2","3","4","6","8"],"radius":["sm","md","lg","xl"],"type":["--font-sans","--font-display","--font-mono"],"motion":["--ease-reveal","--duration-reveal"]},
  "responsive":{"mobile":"Full-width actions; stacked groups.","tablet":"Two-column composition where labels remain adjacent.","desktop":"Maximum content width and stable sidebar."},
  "accessibility":{"contrast":"WCAG 2.2 AA.","name":"Every control has an accessible name.","state":"State is exposed with ARIA or native semantics.","focus":"Visible focus ring; no positive tabindex.","motion":"Reduced motion removes non-essential effects."},
  "copy":{"label":"Concise and specific.","hint":"Explains format or consequence.","error":"Names the correction, not the failure.","success":"Confirms the completed outcome."},
  "events":["focus","blur","pointerdown","pointerup","keydown","change"],
  "composition":{"allowed":["Card","Badge","Button","Text"],"avoid":["Nested interactive controls","Unlabeled icon actions","Color-only status"]},
  "data":{"input":"Organization-scoped data or static presentation.","cache":"Private no-store for organizer data.","mutation":"Optimistic UI must reconcile with server response."},
  "analytics":["component_render","interaction","validation_error"],
  "edgeCases":["Long labels wrap","Missing media","Slow network","Session expiry","Reduced motion","200% text","RTL mirroring","Empty collection","Failed mutation","Duplicate action"],
  "luxury":{"squint":"One dominant focal point.","mute":"Hierarchy survives without color.","freeze":"Every paused frame is balanced.","removeOne":"The loudest effect is removable.","slowMotion":"Timing remains intentional."},
  "futureHook":{"id":"F-01","name":"Composable extension point","note":"Do not expose a dead control until the feature ships."}
 })
(ROOT/'design-system/component-contracts.json').write_text(json.dumps(contracts,indent=2))
# Human-readable component specification.
lines=["# Component Specification Cards","","> Generated from `design-system/component-contracts.json`. Every card is a contract for implementation, accessibility, motion, content, and future extension.",""]
for c in contracts:
 lines += [f"## {c['name']}","",f"- **Category:** {c['category']}",f"- **ARIA role:** `{c['ariaRole']}`",f"- **Provenance:** {c['provenance']}",f"- **Example screen:** {c['exampleScreen']}",f"- **Purpose:** {c['purpose']}","","### Variants",""]
 lines += [f"- `{v}`" for v in c['variants']]
 lines += ["","### Anatomy",""]+[f"{i+1}. {part}" for i,part in enumerate(c['anatomy'])]
 lines += ["","### State matrix",""]
 for state in c['states']: lines.append(f"- **{state}:** Maintains the same information hierarchy and accessible name.")
 lines += ["","### Interaction contract",""]+[f"- **{k.title()}:** {v}" for k,v in c['keyboard'].items()]+[f"- **Pointer {k}:** {v}" for k,v in c['pointer'].items()]
 lines += ["","### Design tokens",""]+[f"- **{k.title()}:** {', '.join(f'`{x}`' for x in v)}" for k,v in c['tokens'].items()]
 lines += ["","### Responsive behavior",""]+[f"- **{k.title()}:** {v}" for k,v in c['responsive'].items()]
 lines += ["","### Accessibility requirements",""]+[f"- **{k.title()}:** {v}" for k,v in c['accessibility'].items()]
 lines += ["","### Content rules",""]+[f"- **{k.title()}:** {v}" for k,v in c['copy'].items()]
 lines += ["","### Events","",", ".join(f"`{e}`" for e in c['events']),"","### Composition",""]
 for x in c['composition']['allowed']: lines.append(f"- Allowed: {x}")
 for x in c['composition']['avoid']: lines.append(f"- Avoid: {x}")
 lines += ["","### Data contract",""]+[f"- **{k.title()}:** {v}" for k,v in c['data'].items()]
 lines += ["","### Analytics","",", ".join(f"`{e}`" for e in c['analytics']),"","### Edge cases",""]+[f"- {x}" for x in c['edgeCases']]
 lines += ["","### Luxury test",""]+[f"- **{k.title()}:** {v}" for k,v in c['luxury'].items()]
 lines += ["","### Future hook","",f"- {c['futureHook']['id']} — {c['futureHook']['name']}: {c['futureHook']['note']}","","---",""]
(ROOT/'docs/COMPONENT-SPECS.md').write_text("\n".join(lines))
# Screen specification cards.
lines=["# Screen Specification Cards","",f"> {len(catalog['screens'])} screens. Generated from the typed catalog. Each entry documents states, content, motion, accessibility, and edge cases.",""]
for s in catalog['screens']:
 lines += [f"## {s['id']} — {s['name']}","",f"- **Group:** {s['group']}",f"- **Provenance:** {s['provenance']}",f"- **Roles:** {s['roles']}",f"- **Risk:** {s['risk']}",f"- **Emotional intent:** {s['emotion']}",f"- **Entry:** `{s['entry']}`",f"- **Exits:** `{s['exits']}`",f"- **Purpose:** {s['why']}","","### Component contract",""]
 lines += [f"- `{c}`" for c in s['components']]
 lines += ["","### States",""]
 for state in s['states']: lines.append(f"- **{state['id']}:** {state['description']}")
 lines += ["","### Sub-surfaces",""]+[f"- `{x['id']}` — {x['name']}: {x['reason']}" for x in s['subScreens']]
 lines += ["","### Copy deck",""]+[f"- **{k.title()}:** {v}" for k,v in s['copy'].items()]
 lines += ["","### Motion storyboard",""]+[f"- **{k.title()}:** {v}" for k,v in s['motion'].items()]
 lines += ["","### Accessibility",""]+[f"- **{k.title()}:** {v}" for k,v in s['accessibility'].items()]
 lines += ["","### Luxury test",""]+[f"- **{k.title()}:** {v}" for k,v in s['luxuryTest'].items()]
 lines += ["","### Edge cases",""]+[f"- {x}" for x in s['edgeCases']]
 lines += ["","### Data contract",""]+[f"- **{k.title()}:** {v}" for k,v in s['data'].items()]
 lines += ["","### Analytics","",", ".join(f"`{e}`" for e in s['analytics']),"","---",""]
(ROOT/'docs/SCREEN-SPECS.md').write_text("\n".join(lines))
print(f"Generated {len(registry)} component cards and {len(catalog['screens'])} screen cards")
