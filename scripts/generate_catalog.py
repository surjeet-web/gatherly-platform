from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
screens = []
def add(id, name, group, emotion, entry, exits, why, components, roles="organizer", risk="medium", states=None, future=""):
    screens.append(dict(id=id,name=name,group=group,provenance="DERIVED",emotion=emotion,entry=entry,exits=exits,why=why,components=components,roles=roles,risk=risk,states=states or ["default","loading","empty","error","offline"],future=future))

add("A1","Cinematic welcome","A","curious → oriented","/","/login,/signup","Establish the brand promise and route guests confidently.",["BrandMark","DisplayTitle","Button"])
add("A2","Value proposition","A","uncertain → interested","/","/signup","Explain the core outcome before asking for commitment.",["EditorialHero","Badge","Button"])
add("A3","Organization sign-up","A","interested → committed","/signup","/dashboard","Create the tenant boundary and owner identity.",["AuthTemplate","Field","Input","Checkbox","Button"],risk="high")
add("A4","Sign-up success","A","committed → welcomed","/signup","/dashboard","Confirm workspace creation and expose the next best action.",["CelebrationTemplate","Button"])
add("A5","First-run checklist","A","welcomed → guided","/dashboard","/events/new","Reduce blank-workspace anxiety with five concrete steps.",["Checklist","Card","Progress"])
add("A6","Guest event browse","A","curious → informed","/e/:slug","/e/:slug/register","Allow discovery without authentication.",["PublicHeader","PublicHero","Section"],roles="guest",risk="low")
add("B1","Sign in","B","returning → authenticated","/login","/dashboard","Authenticate the organization owner.",["AuthTemplate","Field","Input","Button"],risk="high")
add("B2","Forgot password","B","blocked → hopeful","/forgot-password","/login","Start account recovery without exposing account existence.",["AuthTemplate","Field","Input","Button"],risk="high")
add("B3","Reset link sent","B","hopeful → reassured","/forgot-password","/login","Confirm recovery instruction without leaking identity.",["Alert","Button"])
add("B4","New password","B","reassured → secure","/reset-password","/login","Set a strong replacement credential.",["AuthTemplate","PasswordField","Button"],risk="high")
add("B5","Session expired","B","confused → informed","protected route","/login","Explain re-authentication and preserve intended destination.",["SystemStateTemplate","Button"],risk="high")
add("B6","Account inactive","B","blocked → supported","/login","/help","Explain organization suspension and a support path.",["Alert","Button"],risk="high")
add("B7","Suspicious login alert","B","unsafe → protected","email","/settings/security","Warn about unrecognized access and offer session revocation.",["NotificationRow","Button"],future="F-08")
add("B8","Email verification","B","pending → verified","email","/dashboard","Verify ownership of the organization email.",["SystemStateTemplate","Button"],future="F-08")
add("C1","Workspace overview","C","aware → in control","/dashboard","/events,/events/new","Show the health of the organizer’s entire portfolio.",["WorkspaceShell","StatCard","EventCard","ActivityList"])
add("C2","Events list","C","in control → focused","/events","/events/new,/events/:id","Find and filter every event.",["WorkspaceShell","Tabs","SearchInput","EventCard"])
add("C3","Participants list","C","focused → informed","/participants","/events/:id/participants","Find people across all events.",["WorkspaceShell","DataTable","SearchInput"])
add("C4","Analytics","C","informed → insightful","/analytics","/events/:id","Reveal registration momentum and acquisition channels.",["WorkspaceShell","StatCard","BarChart","Progress"])
add("C5","Settings","C","in control → configured","/settings","/dashboard","Manage organization identity and preferences.",["WorkspaceShell","Field","Switch","Card"])
add("C6","Help center","C","blocked → enabled","/help","support form","Provide guidance and a human escape hatch.",["WorkspaceShell","Accordion","Card"])
add("C7","Notifications","C","unaware → caught up","header","event detail","Surface registrations and platform updates.",["Drawer","NotificationRow","Badge"])
add("C8","Global search","C","uncertain → found","header","event or participant","Search across events and participants.",["Modal","SearchInput","ListRow"])
add("D1","Event overview","D","managing → confident","/events/:id","event tabs","Summarize event health and next actions.",["EventShell","StatCard","BarChart","ActivityList"])
add("D2","Event details edit","D","confident → accurate","/events/:id/settings","/events/:id","Update the canonical event record.",["FormTemplate","Field","Input","Select","Button"],risk="high")
add("D3","Event duplicate","D","efficient → leveraged","event menu","/events/new","Reuse a proven event structure safely.",["ActionSheet","Button"],future="F-04")
add("D4","Event archive","D","cluttered → organized","event menu","/events","Remove finished events from active workflows.",["ConfirmDialog","Button"],future="F-04")
add("D5","Event delete","D","decisive → resolved","/events/:id/settings","/events","Permanently remove an event with explicit confirmation.",["ConfirmDialog","Button"],risk="high")
add("D6","Event cancel","D","changed → closed","/events/:id/settings","/events/:id","Close an event while preserving participant records.",["ConfirmDialog","Alert","Button"],risk="high")
add("D7","Public event page","D","curious → convinced","/e/:slug","registration","Tell the event story and answer practical questions.",["PublicHeader","PublicHero","PublicSection","RegisterCard"],roles="guest",risk="low")
add("D8","Event schedule","D","interested → prepared","public page","registration","Help attendees understand how the day flows.",["Timeline","ScheduleRow"],roles="guest",risk="low")
add("D9","Speakers and guests","D","interested → trusting","public page","registration","Build credibility through people and expertise.",["SpeakerGrid","Avatar"],roles="guest",risk="low")
add("D10","Sponsors","D","interested → reassured","public page","registration","Show institutional support and partner trust.",["SponsorRow","Logo"],roles="guest",risk="low")
add("D11","Venue details","D","interested → ready","public page","maps","Remove location and accessibility uncertainty.",["VenueMap","DefinitionList"],roles="guest",risk="low")
add("D12","FAQs","D","hesitant → ready","public page","registration","Resolve common objections before registration.",["Accordion","Button"],roles="guest",risk="low")
add("D13","Contact information","D","blocked → supported","public page","email","Provide a direct human contact path.",["ContactRow","Button"],roles="guest",risk="low")
add("D14","Event not found","D","confused → recovered","invalid URL","/events","Explain broken or unpublished links without leaking data.",["SystemStateTemplate","Button"],roles="guest",risk="low")
add("E1","Share event","E","proud → connected","event header","share sheet","Distribute the public link with a useful preview.",["ShareSheet","CopyField","Button"],future="F-03")
add("E2","Report event","E","concerned → heard","public page","report confirmation","Allow participants to flag inappropriate content.",["Modal","Field","Textarea","Button"],roles="guest",future="F-05")
add("E3","Trust and safety center","E","concerned → safe","/help/safety","report form","Explain safety standards and moderation.",["Card","Accordion","Button"],future="F-05")
add("E4","Organization public profile","E","curious → trusting","organizer link","organizer events","Show the people and philosophy behind events.",["ProfileHeader","EventCard"],future="F-06")
add("F1","Create event hub","F","inspired → started","/events/new","wizard","Choose the event creation path.",["Card","Button","TemplatePicker"])
add("F2","Wizard essentials","F","started → defined","/events/new","wizard media","Capture the canonical event details.",["Stepper","FormTemplate","Field","Input"],risk="high")
add("F3","Wizard media","F","defined → expressive","wizard","wizard template","Add banner, logo, video, capacity, and dates.",["UploadZone","ImagePreview","Field","Input"],risk="medium")
add("F4","Template picker","F","expressive → styled","wizard","wizard review","Choose the visual starting point.",["TemplateCard","Badge","Button"],risk="low")
add("F5","Wizard review","F","styled → ready","wizard","event overview","Review all details before publishing.",["PreviewFrame","DefinitionList","Button"],risk="high")
add("F6","Landing builder","F","ready → distinctive","/events/:id/landing","preview","Compose the public event story without code.",["BuilderLayout","SectionList","LivePreview","Field"],risk="high")
add("F7","Section editor","F","distinctive → precise","landing builder","landing builder","Edit one section’s heading, content, and visibility.",["Field","Input","Textarea","Switch","Button"],risk="medium")
add("F8","Add section sheet","F","expansive → structured","landing builder","landing builder","Add a proven content section type.",["Modal","ListRow","Button"],risk="low")
add("F9","Theme customizer","F","structured → branded","landing builder","landing builder","Adjust accent color and typography.",["Modal","ColorSwatch","Select","Button"],risk="low")
add("F10","Form builder","F","precise → intentional","/events/:id/form","preview","Choose exactly what participant data to collect.",["FieldBuilderList","FieldPreview","Switch","Button"],risk="high")
add("F11","Field editor","F","intentional → validated","form builder","form builder","Configure type, options, requirement, and constraints.",["Modal","Field","Select","Textarea","Input"],risk="high")
add("F12","Ticket manager","F","intentional → bounded","/events/:id/tickets","public page","Control categories and capacity.",["TicketCard","Progress","Modal","Field"],risk="high")
add("F13","Ticket editor","F","bounded → accurate","ticket manager","ticket manager","Edit category name, description, and capacity.",["Modal","Field","Input","Textarea"],risk="high")
add("F14","Publish event","F","ready → live","event settings","public page","Make the event publicly accessible.",["ConfirmDialog","Button","Alert"],risk="high")
add("F15","Unpublish event","F","live → private","event settings","event overview","Hide the public page while preserving data.",["ConfirmDialog","Button"],risk="high")
add("F16","Registration window editor","F","bounded → timed","ticket manager","ticket manager","Define when registration opens and closes.",["DatePicker","Field","Button"],risk="medium")
add("G1","Free ticket selection","G","choosing → committed","public page","registration","Select a free attendance category.",["TicketChoice","Badge","Button"],roles="guest",risk="low")
add("G2","Registration review","G","committed → checked","registration","confirmation","Review ticket and participant details before submit.",["ReviewCard","DefinitionList","Button"],roles="guest",risk="high")
add("G3","Registration processing","G","checked → waiting","registration submit","confirmation","Prevent duplicate submissions and explain progress.",["Button","Progress","StatusLine"],roles="guest",risk="high")
add("G4","Registration success","G","waiting → delighted","registration submit","/ticket/:id","Confirm the seat and provide the ticket.",["CelebrationTemplate","TicketStub","QRCode","Button"],roles="guest",risk="low")
add("G5","Registration closed","G","interested → informed","public page","other events","Explain capacity, date, or publication closure.",["Alert","EmptyState","Button"],roles="guest",risk="low")
add("G6","Category sold out","G","choosing → adaptable","registration","other category","Prevent selection of a full category.",["TicketChoice","Alert"],roles="guest",risk="medium")
add("G7","Ticket download","G","delighted → prepared","confirmation","print","Provide a portable ticket with QR payload.",["Button","TicketStub","QRCode"],roles="guest",risk="low")
add("G8","Ticket print","G","prepared → ready","confirmation","printer","Render a clean printable confirmation.",["PrintTemplate","TicketStub"],roles="guest",risk="low")
add("H1","Profile settings","H","in control → accurate","/settings","/settings","Edit organization identity.",["Field","Input","Textarea","UploadZone"],risk="medium")
add("H2","Notification preferences","H","in control → comfortable","/settings","/settings","Choose which emails and alerts to receive.",["Switch","SettingsRow"],risk="low")
add("H3","Security settings","H","safe → safer","/settings/security","/login","Manage password and active sessions.",["SettingsRow","Button","Badge"],risk="high",future="F-08")
add("H4","Billing settings","H","informed → supported","/settings/billing","billing portal","Show plan and billing management path.",["PlanCard","Button"],future="F-07")
add("H5","Data export","H","in control → portable","/settings/data","download","Export organization-owned data.",["Button","Progress","Alert"],future="F-09")
add("H6","Delete organization","H","decisive → resolved","/settings","/login","Permanently close the tenant with strong confirmation.",["ConfirmDialog","TypeToConfirm","Button"],risk="high")
add("I1","Search entry","I","uncertain → searching","header","search results","Open workspace search.",["SearchInput","Modal"])
add("I2","Search results","I","searching → found","search","detail","Show matching events and participants.",["DataTable","ListRow","Badge"])
add("I3","No results","I","found nothing → guided","search","clear filters","Offer recovery when search has no matches.",["EmptyState","Button"],risk="low")
add("I4","Event filters","I","browsing → focused","/events","filtered list","Narrow events by status and query.",["Tabs","Select","SearchInput"],risk="low")
add("I5","Participant filters","I","browsing → focused","participants","filtered table","Narrow participants by category, date, and query.",["SearchInput","Select","DatePicker"],risk="low")
add("J1","Confirm dialog","J","uncertain → deliberate","destructive action","parent","Prevent accidental destructive actions.",["Modal","Button","Alert"],risk="high")
add("J2","Action sheet","J","unsure → oriented","event menu","action","Present contextual event actions.",["Drawer","ListRow","Button"],risk="medium")
add("J3","Notification drawer","J","unaware → informed","header","notification target","Review recent activity without leaving context.",["Drawer","NotificationRow","Badge"],risk="low")
add("J4","Image viewer","J","curious → informed","media","media","Inspect uploaded event imagery.",["Modal","Image","Button"],risk="low")
add("J5","Media upload states","J","preparing → ready","upload zone","form","Explain progress, validation, and failures.",["UploadZone","Progress","Alert"],risk="medium")
add("J6","Toast success","J","completed → reassured","action","none","Confirm successful state changes.",["Toast","Icon"],risk="low")
add("J7","Toast error","J","failed → recoverable","action","retry","Explain failures and a recovery path.",["Toast","Alert","Button"],risk="medium")
add("J8","Coach marks","J","new → competent","first run","feature","Teach one action at a time.",["CoachMark","Button"],future="F-10")
add("K1","First event published","K","accomplished → proud","publish","event page","Celebrate the first meaningful milestone.",["CelebrationTemplate","Badge","Button"],risk="low")
add("K2","First registration","K","hopeful → validated","registration","participants","Signal that the event is gaining traction.",["CelebrationTemplate","StatCard"],risk="low")
add("K3","Capacity milestone","K","progressing → motivated","dashboard","event analytics","Recognize meaningful attendance milestones.",["Badge","Progress","Toast"],future="F-10")
add("K4","Weekly digest","K","busy → informed","email","dashboard","Summarize progress and next actions.",["EmailTemplate","StatCard","Button"],future="F-11")
add("L1","Notification inbox","L","unaware → caught up","/notifications","target","Group unread and historical notifications.",["NotificationRow","Tabs","Badge"],future="F-11")
add("L2","Registration alert","L","unaware → delighted","email","participant detail","Notify organizers of new participants.",["EmailTemplate","Button"],risk="low")
add("L3","Abandoned registration resume","L","interrupted → returning","email","registration","Help guests finish an incomplete registration.",["EmailTemplate","Button"],future="F-11")
add("M1","Portfolio insights","M","aware → analytical","/analytics","event analytics","Understand performance across events.",["StatCard","BarChart","Progress"])
add("M2","Registration trend","M","analytical → insightful","/analytics","date range","Inspect changes over time.",["LineChart","DateRangePicker"],risk="low")
add("M3","Acquisition channels","M","insightful → strategic","/analytics","share tools","Show which channels drive registrations.",["BarChart","DefinitionList"],risk="low")
add("M4","Participant answers","M","curious → informed","participant detail","export","Read every submitted answer in context.",["DefinitionList","DataTable"],risk="medium")
add("O1","Contact support","O","blocked → supported","/help","confirmation","Send a detailed support request.",["Modal","Field","Textarea","Button"],risk="medium")
add("O2","Support ticket status","O","waiting → informed","email","ticket detail","Track a support request.",["Timeline","Badge"],future="F-12")
add("O3","Terms acceptance","O","uncertain → informed","signup","signup","Present legal terms before commitment.",["Modal","ScrollArea","Checkbox"],risk="high")
add("O4","Privacy controls","O","concerned → in control","/settings/privacy","/settings","Explain data use and participant privacy.",["SettingsRow","Switch","Accordion"],future="F-09")
add("P1","Mobile workspace","P","desktop → portable","mobile","all tabs","Adapt navigation and density for small screens.",["WorkspaceShell","Drawer","Card"],risk="medium")
add("P2","Tablet master-detail","P","portable → efficient","tablet","detail","Use space for side-by-side management.",["MasterDetail","DataTable","Card"],risk="medium")
add("P3","Large-text mode","P","standard → accessible","accessibility setting","all screens","Keep critical actions usable at 200% text.",["All primitives","ResponsiveStack"],risk="medium")
add("P4","RTL layout","P","LTR → mirrored","language setting","all screens","Mirror navigation and layout without breaking data.",["All primitives","LogicalProperties"],future="F-13")
add("Q1","Full-screen offline","Q","confused → informed","network loss","retry","Explain offline status and preserve drafts.",["SystemStateTemplate","Button","Alert"],risk="medium")
add("Q2","Server maintenance","Q","blocked → patient","503","retry","Explain temporary unavailability.",["SystemStateTemplate","Button"],risk="medium")
add("Q3","404 not found","Q","lost → recovered","invalid URL","/dashboard","Provide a clear route back.",["SystemStateTemplate","Button"],risk="low")
add("Q4","Permission denied","Q","blocked → informed","403","/dashboard","Explain insufficient permissions.",["SystemStateTemplate","Button"],risk="high")
add("Q5","Storage full","Q","concerned → safe","upload error","manage files","Explain storage limits and recovery.",["Alert","Button"],future="F-14")
add("Q6","Low battery mode","Q","normal → conserved","device setting","all screens","Reduce effects while preserving function.",["PerformanceTier","StaticLuxury"],future="F-14")
add("Q7","Slow network","Q","waiting → informed","network throttle","retry","Show honest progress and preserve input.",["Banner","Progress","Skeleton"],risk="medium")
add("Q8","Force update","Q","outdated → current","version gate","store","Require a safe supported app version.",["SystemStateTemplate","Button"],future="F-14")
add("Q9","Region restricted","Q","blocked → informed","geo restriction","support","Explain region availability.",["SystemStateTemplate","Button"],future="F-14")
add("Q10","Account suspended","Q","blocked → supported","admin action","/help","Explain tenant suspension and appeal path.",["Alert","Button"],risk="high")
add("Q11","Draft recovery","Q","interrupted → relieved","app restart","draft","Restore unsaved work after interruption.",["Banner","Button"],risk="medium")
add("Q12","Rate limited","Q","blocked → patient","429","retry","Explain request limits and retry timing.",["Alert","Button"],risk="medium")
add("Q13","Feature flag off","Q","expecting → informed","flag","fallback","Explain unavailable features without dead ends.",["SystemStateTemplate","Button"],future="F-14")
add("Q14","Crash recovery","Q","failed → relieved","restart","restored state","Restore the last safe application state.",["SystemStateTemplate","Button"],future="F-14")
add("T1","Luxury splash","T","anticipating → immersed","cold start","/login","Create a calm cinematic entrance.",["BrandMark","DisplayTitle","AmbientGlow"],risk="low")
add("T2","Editorial event hero","T","curious → captivated","public page","about","Make the event feel like an editorial story.",["PublicHero","DisplayTitle","Badge"],roles="guest",risk="low")
add("T3","Confirmation seal","T","waiting → celebrated","registration","ticket","Turn confirmation into a memorable ritual.",["Seal","TicketStub","QRCode"],roles="guest",risk="low")
add("T4","Sign-out farewell","T","leaving → respected","logout","/login","End the session gracefully without guilt.",["Modal","DisplayTitle","Button"],risk="low")
add("V1","Shared hero transition","V","browsing → focused","event card","event overview","Preserve spatial context between list and detail.",["MotionPrimitive","EventCard"],risk="low")
add("V2","Curtain auth transition","V","guest → member","login","dashboard","Mark the transition into the workspace.",["MotionPrimitive","AuthTemplate"],risk="low")
add("V3","Modal depth transition","V","focused → sheltered","modal open","modal close","Separate temporary tasks from the page.",["MotionPrimitive","Modal"],risk="low")
add("V4","Sheet expansion","V","compact → detailed","drawer","fullscreen","Expand contextual work without losing origin.",["MotionPrimitive","Drawer"],risk="low")
add("R1","AI event copy assistant","R","blank page → inspired","future","event builder","Generate editable draft copy with approval.",["AgentOrb","PromptBar","ApprovalSheet"],future="")
add("R2","Smart schedule builder","R","planning → organized","future","schedule","Suggest a balanced event schedule.",["AgentOrb","PlanStepCard"],future="F-02")
add("R3","Team roles","R","solo → collaborative","future","settings","Invite teammates with scoped permissions.",["MemberTable","RolePicker"],future="F-15")
add("R4","Native mobile app","R","web → native","future","app store","Bring the workspace to iOS and Android.",["NativeShell","TabBar"],future="F-16")

base_states = {
 "default": "The primary content is visible and the main action is clear.",
 "loading": "A layout-matched skeleton appears within 200ms without shifting content.",
 "empty": "A specific empty state explains why the area is empty and offers the next action.",
 "error": "A specific, recoverable message explains what happened and how to continue.",
 "offline": "A persistent banner explains connectivity loss and preserves local input.",
 "submitting": "The primary action is disabled, shows progress, and prevents duplicate requests.",
 "success": "A clear confirmation acknowledges the completed action and exposes the next step.",
 "invalid": "Inline errors identify the exact field and the correction required.",
 "permission-denied": "The screen explains the missing permission without exposing protected data.",
 "destructive-confirm": "A deliberate confirmation describes the blast radius before any change.",
 "partial-data": "Available data remains usable while failed sections are identified.",
 "reduced-motion": "All content and actions remain available with animation removed."
}
subscreens = ["Contextual action menu","Confirmation dialog","Loading skeleton","Error and retry state","Empty state","Success toast"]
edge_cases = [
 "Long event names wrap without truncating the primary action.",
 "Missing optional content falls back to concise organizer copy.",
 "Slow imagery retains layout dimensions and shows a neutral placeholder.",
 "Network loss preserves typed form values.",
 "Double-tap submit is idempotent and does not create duplicate registrations.",
 "Session expiry returns the user to the intended destination after sign-in.",
 "Concurrent capacity changes are rechecked on the server.",
 "Large participant lists remain searchable and paginated.",
 "Screen readers announce status changes and validation errors.",
 "Keyboard focus is trapped in dialogs and restored on close.",
 "200% text scaling keeps critical actions visible.",
 "Reduced-motion preference removes non-essential animation.",
 "RTL mirroring preserves IDs, dates, URLs, and data direction.",
 "Small screens use full-width actions and stacked form fields.",
 "Deleted records return a consistent not-found response.",
 "Timezone differences are displayed with an explicit event time zone."
]
copy = {
 "title": "{screen-specific title}",
 "body": "{screen-specific supporting copy}",
 "primary": "{contextual primary verb}",
 "secondary": "{contextual secondary verb}",
 "empty": "Nothing here yet. Here is the most useful next step.",
 "error": "We couldn’t complete that action. Your information is safe. Please try again.",
 "success": "Done. Your changes are saved.",
 "loading": "Getting things ready…"
}
analytics = ["screen_view","primary_action_tapped","validation_error","submit_started","submit_succeeded","submit_failed"]
future_slots = [
 {"id":"F-01","horizon":"NEXT","feature":"AI event copy assistant","parent":"Landing builder","entry":"Write with Gatherly","data":"Event brief and tone","metric":"Time to first published page"},
 {"id":"F-02","horizon":"NEXT","feature":"Smart schedule builder","parent":"Schedule section","entry":"Suggest schedule","data":"Session list and constraints","metric":"Schedule completion rate"},
 {"id":"F-03","horizon":"NEXT","feature":"Native share sheet","parent":"Public event","entry":"Share","data":"Public URL and preview image","metric":"Registrations per share"},
 {"id":"F-04","horizon":"NEXT","feature":"Duplicate and archive","parent":"Events list","entry":"Event menu","data":"Event structure","metric":"Events created per organizer"},
 {"id":"F-05","horizon":"LATER","feature":"Public report form","parent":"Public event","entry":"Report","data":"Reason and evidence","metric":"Report resolution time"},
 {"id":"F-06","horizon":"LATER","feature":"Organization profile","parent":"Public event","entry":"Organizer link","data":"Public organization details","metric":"Profile-to-registration conversion"},
 {"id":"F-07","horizon":"LATER","feature":"Billing portal","parent":"Settings","entry":"Manage plan","data":"Subscription and invoices","metric":"Upgrade conversion"},
 {"id":"F-08","horizon":"NEXT","feature":"Security center","parent":"Settings","entry":"Security","data":"Sessions and auth events","metric":"Session revocation rate"},
 {"id":"F-09","horizon":"LATER","feature":"Privacy and data controls","parent":"Settings","entry":"Privacy","data":"Consent and retention","metric":"Data request completion"},
 {"id":"F-10","horizon":"LATER","feature":"Milestone celebrations","parent":"Dashboard","entry":"Capacity milestone","data":"Registration milestones","metric":"Organizer retention"},
 {"id":"F-11","horizon":"NEXT","feature":"Notification center","parent":"Header","entry":"Inbox","data":"Notification events","metric":"Notification engagement"},
 {"id":"F-12","horizon":"LATER","feature":"Support tickets","parent":"Help","entry":"Contact support","data":"Request and responses","metric":"Time to resolution"},
 {"id":"F-13","horizon":"LATER","feature":"Localization and RTL","parent":"Workspace","entry":"Language","data":"Locale resources","metric":"International activation"},
 {"id":"F-14","horizon":"LATER","feature":"Resilience controls","parent":"System","entry":"Diagnostics","data":"Performance and recovery state","metric":"Crash-free sessions"},
 {"id":"F-15","horizon":"LATER","feature":"Team roles","parent":"Settings","entry":"Invite teammate","data":"Member and role","metric":"Teams per organization"},
 {"id":"F-16","horizon":"LATER","feature":"Native mobile app","parent":"Workspace","entry":"Download app","data":"Shared API","metric":"Mobile weekly active organizers"}
]

catalog = {"meta":{"product":"Gatherly","version":"v13.1-compliance","brandTier":"Luxury","agentic":False,"motionSignatures":["The Reveal","The Seal","The Curtain"],"screenCount":len(screens),"sourceNote":"Untitled.txt is truncated inside a CSS block at line 2129; all readable requirements are represented."},"screens":screens,"futureSlots":future_slots}
for screen in screens:
    screen["states"] = [{"id":state,"description":base_states.get(state,"The screen renders a purpose-specific variant with clear recovery.")} for state in screen["states"]]
    screen["subScreens"] = [{"id":f'{screen["id"]}.{i+1}',"name":name,"reason":"Required contextual surface or resilience state."} for i,name in enumerate(subscreens)]
    screen["copy"] = copy
    screen["analytics"] = analytics
    screen["motion"] = {"entrance":"The Reveal: background 0ms, content 120ms, controls 280ms; 800ms ease-out.","idle":"At most one ambient loop; disabled for reduced motion.","interaction":"Press scale 0.985 with no luxury overshoot; release settles at 220ms.","exit":"Reverse at 60% duration; content first, background last.","fallback":"Crossfade 180ms with no parallax, sheen, or particles."}
    screen["accessibility"] = {"contrast":"WCAG 2.2 AA; body text >= 4.5:1, large text and UI >= 3:1.","targets":"Minimum 44x44 CSS pixels.","keyboard":"Logical tab order, visible focus, Escape closes overlays.","screenReader":"Semantic landmarks, names, states, and live status announcements.","motion":"Respects prefers-reduced-motion.","text":"Supports 200% without losing critical actions."}
    screen["edgeCases"] = edge_cases
    screen["data"] = {"source":"Organization-scoped API or published public projection.","cache":"Private no-store for organizer data; public pages revalidated on publish.","realtime":"Polling or refresh after mutations; no hidden background writes."}
    screen["luxuryTest"] = {"squint":"One focal point and clear hierarchy.","mute":"Type and contrast carry the composition without color.","freeze":"Every paused frame remains balanced.","removeOne":"The loudest effect can be removed without loss of meaning.","slowMotion":"Reveal and settle remain intentional at 0.25x."}

# Hoist fields identical on every screen into one shared defaults block.
# Per-screen entries keep only what actually differs; consumers merge defaults.
shared_keys = ["provenance", "states", "copy", "analytics", "motion", "accessibility", "edgeCases", "data", "luxuryTest"]
defaults = {k: screens[0][k] for k in shared_keys}
for screen in screens:
    for k in shared_keys:
        screen.pop(k, None)
catalog = {"meta": catalog["meta"], "defaults": defaults, "screens": screens, "futureSlots": future_slots}

out = ROOT / "design-system" / "screen-catalog.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(catalog, indent=2, ensure_ascii=False))
print(f"Generated {len(screens)} screens in {out}")
