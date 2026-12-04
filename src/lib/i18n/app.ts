import type { Lang } from './translations';

export interface AppText {
  show: string; hide: string;
  // auth
  noAccount: string; createOne: string; haveAccount: string; signIn: string;
  signupTitle: string; signupSub: string; fName: string; fOrg: string; fEmail: string; fPassword: string;
  passwordHint: string; createAccount: string; creating: string;
  limitsTitle: string; limits: string[];
  errors: Record<string, string>;
  // dashboard
  onboardTitle: string; onboardSub: string; steps: [string, string, string, string]; stepsDone: string;
  projectsEmpty: string; invoicesEmpty: string;
  addProject: string; projectTitle: string; envStaging: string; envProduction: string; createProject: string;
  newInvoice: string; invDesc: string; invAmount: string; invPaid: string; invPending: string; createInvoice: string;
  pdfNote: string;
  teamTitle: string; teamSub: string; memberEmail: string; addMember: string; remove: string; you: string;
  roles: Record<string, string>; memberHint: string; membersReadOnly: string;
  dangerTitle: string; dangerBody: string; dangerPassword: string; dangerBtn: string; dangerConfirm: string;
  footerNote: string; noPermission: string; demoNote: string;
  inviteTitle: string; inviteRole: string; inviteDays: string; inviteDay1: string; inviteDay3: string; inviteDay7: string;
  inviteCreate: string; inviteCopy: string; inviteCopied: string; inviteWarn: string;
  joinTitle: string; joinBody: string; joinAccept: string; joinNeedAccount: string; joinInvalid: string; joinDone: string;
  forgotLink: string; forgotTitle: string; forgotBody: string; forgotSend: string; forgotSent: string;
  resetTitle: string; resetNewPw: string; resetSave: string; resetDone: string; resetInvalid: string;
  verifyCheck: string; verifiedOk: string; verifiedBad: string; inviteEmail: string; inviteEmailSent: string; payNow: string; payPaid: string; backToLogin: string;
  joinSignup: string; joinSignin: string; signupJoining: string; noEmailNote: string;
}

const errorsEn = {
  invalid_email: 'Enter a valid email address.',
  weak_password: 'Password needs 10+ characters with at least one letter and one number.',
  invalid_name: 'Enter your name (up to 80 characters).',
  invalid_org: 'Enter a workspace name (2 to 80 characters).',
  email_taken: 'An account with this email already exists.',
  busy: 'Sign-ups are paused for a while because the free tier is busy. Try again later.',
  rate_limited: 'Too many sign-ups from this address. Try again later.',
  generic: 'Something went wrong. Try again.',
  invalid_invite: 'This invite link is invalid or has expired.',
  unverified: 'Confirm your email first. Check your inbox.',
  email_failed: 'Could not send the email. Try again later.',
  email_disabled: 'Email is not set up on this deployment.',
  invalid_token: 'This link is invalid or has expired.',
  org_full: 'This workspace has reached its member limit.',
};

export const APP_TEXT: Record<Lang, AppText> = {
  en: {
    show: 'Show password', hide: 'Hide password',
    noAccount: 'No account yet?', createOne: 'Create a workspace', haveAccount: 'Already have an account?', signIn: 'Sign in',
    signupTitle: 'Create your workspace', signupSub: 'You become the admin of a new, private organization.',
    fName: 'Your name', fOrg: 'Workspace name', fEmail: 'Email', fPassword: 'Password',
    passwordHint: '10+ characters, at least one letter and one number.', createAccount: 'Create workspace', creating: '...',
    limitsTitle: 'Before you sign up',
    limits: [
      'Free hobby deployment: data lives on a free database and may be reset or removed at any time.',
      'The app cannot send email: no email verification and no password reset. Keep your password safe.',
      'Invoices are records plus a PDF. No online payments are processed.',
      'Do not store sensitive or personal customer data here.',
    ],
    errors: errorsEn,
    onboardTitle: 'Welcome. Your workspace is empty.', onboardSub: 'Four quick steps to get going:',
    steps: ['Add your first project or client', 'Create your first invoice', 'Mint an API key', 'Add a teammate (by email or invite link)'],
    stepsDone: 'Done',
    projectsEmpty: 'No projects yet. Add your first one below.', invoicesEmpty: 'No invoices yet. Create your first one above.',
    addProject: 'Add project / client', projectTitle: 'Project or client name', envStaging: 'Staging', envProduction: 'Production', createProject: '+ Add',
    newInvoice: 'New invoice', invDesc: 'Description', invAmount: 'Amount (USD)', invPaid: 'Paid', invPending: 'Pending', createInvoice: '+ Create invoice',
    pdfNote: 'Invoice PDFs support Latin and Arabic text.',
    teamTitle: 'Team', teamSub: 'Members of', memberEmail: 'Email of a registered user', addMember: '+ Add', remove: 'REMOVE', you: 'you',
    roles: { ADMIN: 'Admin', MANAGER: 'Manager', CLIENT: 'Client' },
    memberHint: 'Add someone who already has an account by email, or create an invite link below for people who do not have one yet.',
    membersReadOnly: 'Only admins can add or remove members.',
    dangerTitle: 'Delete my account', dangerBody: 'Removes your login and every workspace where you are the only member, with all its data. This cannot be undone.',
    dangerPassword: 'Confirm with your password', dangerBtn: 'Delete account', dangerConfirm: 'Delete your account and its data for good?',
    inviteTitle: 'Invite link', inviteRole: 'Role', inviteDays: 'Valid for', inviteDay1: '1 day', inviteDay3: '3 days', inviteDay7: '7 days',
    inviteCreate: 'Create link', inviteCopy: 'COPY', inviteCopied: 'COPIED',
    inviteWarn: 'Anyone who has this link can join as this role until it expires. Links cannot be revoked one by one: to cut off access, remove the member. Only you (an admin) can make links, and they stop working if you stop being an admin.',
    joinTitle: 'You are invited', joinBody: 'Join {org} as {role}.', joinAccept: 'Join workspace', joinNeedAccount: 'Sign in or create an account to join.', joinInvalid: 'This invite link is invalid or has expired.', joinDone: 'You joined {org}.',
    joinSignup: 'Create account and join', joinSignin: 'Sign in to join', signupJoining: 'You are joining {org} as {role}. No new workspace will be created.',
    noEmailNote: 'This app cannot send email, so there is no email verification and no password reset. If a teammate forgets their password they need a new account and a new invite link.',
    forgotLink: 'Forgot password?', forgotTitle: 'Reset your password', forgotBody: 'Enter your email. If an account exists, we send a reset link valid for one hour.', forgotSend: 'Send reset link', forgotSent: 'If an account exists for that email, a reset link is on its way.',
    resetTitle: 'Choose a new password', resetNewPw: 'New password', resetSave: 'Save password', resetDone: 'Password changed. You can sign in now.', resetInvalid: 'This reset link is invalid or has expired.',
    verifyCheck: 'Check your inbox and open the confirmation link to finish signing up.', verifiedOk: 'Email confirmed. You can sign in.', verifiedBad: 'That confirmation link is invalid or has expired.',
    inviteEmail: 'Email it to (optional)', inviteEmailSent: 'Invite emailed.', payNow: 'Pay online', payPaid: 'Paid', backToLogin: 'Back to sign in',
    footerNote: 'Hobby deployment on free tiers. No email verification, no payments, data may be reset.', noPermission: 'Your role cannot do this.', demoNote: 'Shared sample workspace: the data is the same for every visitor and is read-only. Create your own workspace to add and edit data.',
  },
  ar: {
    show: 'إظهار كلمة المرور', hide: 'إخفاء كلمة المرور',
    noAccount: 'ماعندكش حساب؟', createOne: 'أنشئ مساحة عمل', haveAccount: 'عندك حساب بالفعل؟', signIn: 'تسجيل الدخول',
    signupTitle: 'أنشئ مساحة العمل بتاعتك', signupSub: 'هتبقى مدير مؤسسة جديدة وخاصة بيك.',
    fName: 'اسمك', fOrg: 'اسم مساحة العمل', fEmail: 'البريد الإلكتروني', fPassword: 'كلمة المرور',
    passwordHint: '10 حروف أو أكتر، فيها حرف ورقم على الأقل.', createAccount: 'إنشاء مساحة العمل', creating: '...',
    limitsTitle: 'قبل ما تسجل',
    limits: [
      'نشر تجريبي مجاني: البيانات على قاعدة بيانات مجانية وممكن تتمسح أو تتصفر في أي وقت.',
      'التطبيق مش بيبعت إيميلات: مفيش تأكيد بريد ولا استعادة لكلمة المرور. احتفظ بكلمة المرور.',
      'الفواتير سجلات مع ملف PDF. مفيش دفع إلكتروني.',
      'متحطش بيانات حساسة أو بيانات شخصية للعملاء هنا.',
    ],
    errors: {
      invalid_email: 'اكتب بريد إلكتروني صحيح.',
      weak_password: 'كلمة المرور لازم 10 حروف أو أكتر فيها حرف ورقم على الأقل.',
      invalid_name: 'اكتب اسمك (حتى 80 حرف).',
      invalid_org: 'اكتب اسم مساحة العمل (من 2 إلى 80 حرف).',
      email_taken: 'فيه حساب بنفس البريد ده بالفعل.',
      busy: 'التسجيل متوقف مؤقتاً لأن الخدمة المجانية مشغولة. جرّب بعدين.',
      rate_limited: 'تسجيلات كتير من نفس العنوان. جرّب بعدين.',
      generic: 'حصلت مشكلة. جرّب تاني.',
      invalid_invite: 'رابط الدعوة ده غير صالح أو انتهت صلاحيته.',
      unverified: 'أكّد بريدك الأول. شوف صندوق الوارد.',
      email_failed: 'مقدرناش نبعت الإيميل. جرّب بعدين.',
      email_disabled: 'الإيميل مش متفعل على النشر ده.',
      invalid_token: 'الرابط ده غير صالح أو انتهت صلاحيته.',
      org_full: 'مساحة العمل وصلت للحد الأقصى من الأعضاء.',
    },
    onboardTitle: 'أهلاً. مساحة العمل فاضية.', onboardSub: 'أربع خطوات سريعة تبدأ بيها:',
    steps: ['أضف أول مشروع أو عميل', 'أنشئ أول فاتورة', 'أنشئ مفتاح API', 'أضف زميل (بالبريد أو برابط دعوة)'],
    stepsDone: 'تم',
    projectsEmpty: 'مفيش مشاريع لسه. أضف أول واحد تحت.', invoicesEmpty: 'مفيش فواتير لسه. أنشئ أول واحدة فوق.',
    addProject: 'إضافة مشروع / عميل', projectTitle: 'اسم المشروع أو العميل', envStaging: 'تجريبي', envProduction: 'إنتاج', createProject: '+ إضافة',
    newInvoice: 'فاتورة جديدة', invDesc: 'الوصف', invAmount: 'المبلغ (دولار)', invPaid: 'مدفوعة', invPending: 'قيد المعالجة', createInvoice: '+ إنشاء فاتورة',
    pdfNote: 'ملف PDF بيدعم النص اللاتيني والعربي.',
    teamTitle: 'الفريق', teamSub: 'أعضاء', memberEmail: 'بريد مستخدم مسجل', addMember: '+ إضافة', remove: 'إزالة', you: 'أنت',
    roles: { ADMIN: 'مدير', MANAGER: 'مشرف', CLIENT: 'عميل' },
    memberHint: 'أضف شخص عنده حساب بالبريد، أو اعمل رابط دعوة تحت لحد معندوش حساب لسه.',
    membersReadOnly: 'المديرين بس هما اللي يضيفوا أو يشيلوا أعضاء.',
    dangerTitle: 'حذف حسابي', dangerBody: 'بيمسح حسابك وأي مساحة عمل إنت العضو الوحيد فيها مع كل بياناتها. مينفعش التراجع.',
    dangerPassword: 'أكّد بكلمة المرور', dangerBtn: 'حذف الحساب', dangerConfirm: 'تحذف حسابك وبياناته نهائياً؟',
    inviteTitle: 'رابط دعوة', inviteRole: 'الدور', inviteDays: 'صالح لمدة', inviteDay1: 'يوم', inviteDay3: '3 أيام', inviteDay7: '7 أيام',
    inviteCreate: 'إنشاء رابط', inviteCopy: 'نسخ', inviteCopied: 'تم النسخ',
    inviteWarn: 'أي حد معاه الرابط ده يقدر ينضم بالدور ده لحد ما ينتهي. الروابط مينفعش تتلغي واحد واحد: لو عايز توقف الوصول شيل العضو. إنت (المدير) بس اللي تقدر تعمل روابط، وبتبطل تشتغل لو مبقتش مدير.',
    joinTitle: 'أنت مدعو', joinBody: 'انضم إلى {org} بدور {role}.', joinAccept: 'انضم لمساحة العمل', joinNeedAccount: 'سجّل الدخول أو أنشئ حساب علشان تنضم.', joinInvalid: 'رابط الدعوة ده غير صالح أو انتهت صلاحيته.', joinDone: 'انضممت إلى {org}.',
    joinSignup: 'أنشئ حساب وانضم', joinSignin: 'سجّل الدخول وانضم', signupJoining: 'إنت بتنضم إلى {org} بدور {role}. مش هتتعمل مساحة عمل جديدة.',
    noEmailNote: 'التطبيق ده مش بيبعت إيميلات، فمفيش تأكيد بريد ولا استعادة كلمة مرور. لو زميل نسي كلمة المرور لازم يعمل حساب جديد وياخد رابط دعوة جديد.',
    forgotLink: 'نسيت كلمة المرور؟', forgotTitle: 'استعادة كلمة المرور', forgotBody: 'اكتب بريدك. لو فيه حساب هنبعتلك رابط استعادة صالح لمدة ساعة.', forgotSend: 'ابعت رابط الاستعادة', forgotSent: 'لو فيه حساب بالبريد ده، رابط الاستعادة في الطريق.',
    resetTitle: 'اختار كلمة مرور جديدة', resetNewPw: 'كلمة المرور الجديدة', resetSave: 'حفظ كلمة المرور', resetDone: 'اتغيرت كلمة المرور. تقدر تسجل الدخول دلوقتي.', resetInvalid: 'رابط الاستعادة ده غير صالح أو انتهت صلاحيته.',
    verifyCheck: 'افتح بريدك واضغط على رابط التأكيد علشان تكمل التسجيل.', verifiedOk: 'تم تأكيد البريد. تقدر تسجل الدخول.', verifiedBad: 'رابط التأكيد ده غير صالح أو انتهت صلاحيته.',
    inviteEmail: 'ابعته على بريد (اختياري)', inviteEmailSent: 'اتبعتت الدعوة بالبريد.', payNow: 'ادفع أونلاين', payPaid: 'مدفوعة', backToLogin: 'رجوع لتسجيل الدخول',
    footerNote: 'نشر تجريبي على خدمات مجانية. مفيش تأكيد بريد ولا دفع، والبيانات ممكن تتصفر.', noPermission: 'دورك مش بيسمح بكده.', demoNote: 'مساحة عمل تجريبية مشتركة: البيانات واحدة لكل الزوار وللقراءة فقط. اعمل مساحة عمل خاصة بيك علشان تضيف وتعدل.',
  },
  de: {
    show: 'Passwort anzeigen', hide: 'Passwort verbergen',
    noAccount: 'Noch kein Konto?', createOne: 'Workspace erstellen', haveAccount: 'Schon ein Konto?', signIn: 'Anmelden',
    signupTitle: 'Workspace erstellen', signupSub: 'Du wirst Admin einer neuen, privaten Organisation.',
    fName: 'Dein Name', fOrg: 'Workspace-Name', fEmail: 'E-Mail', fPassword: 'Passwort',
    passwordHint: 'Mindestens 10 Zeichen, mindestens ein Buchstabe und eine Zahl.', createAccount: 'Workspace erstellen', creating: '...',
    limitsTitle: 'Vor der Anmeldung',
    limits: [
      'Kostenloses Hobby-Deployment: Die Daten liegen in einer kostenlosen Datenbank und können jederzeit zurückgesetzt oder gelöscht werden.',
      'Die App kann keine E-Mails senden: keine E-Mail-Verifizierung und kein Zurücksetzen des Passworts. Bewahre dein Passwort sicher auf.',
      'Rechnungen sind Datensätze mit PDF. Es werden keine Online-Zahlungen verarbeitet.',
      'Speichere hier keine sensiblen oder personenbezogenen Kundendaten.',
    ],
    errors: {
      invalid_email: 'Gib eine gültige E-Mail-Adresse ein.',
      weak_password: 'Das Passwort braucht mindestens 10 Zeichen mit mindestens einem Buchstaben und einer Zahl.',
      invalid_name: 'Gib deinen Namen ein (bis zu 80 Zeichen).',
      invalid_org: 'Gib einen Workspace-Namen ein (2 bis 80 Zeichen).',
      email_taken: 'Es gibt bereits ein Konto mit dieser E-Mail.',
      busy: 'Anmeldungen sind vorübergehend pausiert, weil der kostenlose Tarif ausgelastet ist. Versuche es später erneut.',
      rate_limited: 'Zu viele Anmeldungen von dieser Adresse. Versuche es später erneut.',
      generic: 'Etwas ist schiefgelaufen. Versuche es erneut.',
      invalid_invite: 'Dieser Einladungslink ist ungültig oder abgelaufen.',
      unverified: 'Bestätige zuerst deine E-Mail. Prüfe dein Postfach.',
      email_failed: 'Die E-Mail konnte nicht gesendet werden. Versuche es später erneut.',
      email_disabled: 'E-Mail ist bei diesem Deployment nicht eingerichtet.',
      invalid_token: 'Dieser Link ist ungültig oder abgelaufen.',
      org_full: 'Dieser Workspace hat sein Mitgliederlimit erreicht.',
    },
    onboardTitle: 'Willkommen. Dein Workspace ist leer.', onboardSub: 'Vier kurze Schritte zum Start:',
    steps: ['Erstes Projekt oder ersten Kunden anlegen', 'Erste Rechnung erstellen', 'API-Schlüssel erzeugen', 'Teammitglied hinzufügen (per E-Mail oder Einladungslink)'],
    stepsDone: 'Erledigt',
    projectsEmpty: 'Noch keine Projekte. Lege unten das erste an.', invoicesEmpty: 'Noch keine Rechnungen. Erstelle oben die erste.',
    addProject: 'Projekt / Kunde hinzufügen', projectTitle: 'Projekt- oder Kundenname', envStaging: 'Staging', envProduction: 'Produktion', createProject: '+ Hinzufügen',
    newInvoice: 'Neue Rechnung', invDesc: 'Beschreibung', invAmount: 'Betrag (USD)', invPaid: 'Bezahlt', invPending: 'In Bearbeitung', createInvoice: '+ Rechnung erstellen',
    pdfNote: 'Rechnungs-PDFs unterstützen lateinische und arabische Schrift.',
    teamTitle: 'Team', teamSub: 'Mitglieder von', memberEmail: 'E-Mail eines registrierten Nutzers', addMember: '+ Hinzufügen', remove: 'ENTFERNEN', you: 'du',
    roles: { ADMIN: 'Admin', MANAGER: 'Manager', CLIENT: 'Kunde' },
    memberHint: 'Füge jemanden mit Konto per E-Mail hinzu, oder erstelle unten einen Einladungslink für Personen ohne Konto.',
    membersReadOnly: 'Nur Admins können Mitglieder hinzufügen oder entfernen.',
    dangerTitle: 'Mein Konto löschen', dangerBody: 'Entfernt dein Login und jeden Workspace, in dem du das einzige Mitglied bist, samt aller Daten. Das lässt sich nicht rückgängig machen.',
    dangerPassword: 'Mit Passwort bestätigen', dangerBtn: 'Konto löschen', dangerConfirm: 'Konto und Daten endgültig löschen?',
    inviteTitle: 'Einladungslink', inviteRole: 'Rolle', inviteDays: 'Gültig für', inviteDay1: '1 Tag', inviteDay3: '3 Tage', inviteDay7: '7 Tage',
    inviteCreate: 'Link erstellen', inviteCopy: 'KOPIEREN', inviteCopied: 'KOPIERT',
    inviteWarn: 'Jeder mit diesem Link kann bis zum Ablauf mit dieser Rolle beitreten. Links lassen sich nicht einzeln widerrufen: Um den Zugang zu beenden, entferne das Mitglied. Nur Admins können Links erstellen, und sie funktionieren nicht mehr, wenn du kein Admin mehr bist.',
    joinTitle: 'Du wurdest eingeladen', joinBody: 'Tritt {org} als {role} bei.', joinAccept: 'Workspace beitreten', joinNeedAccount: 'Melde dich an oder erstelle ein Konto, um beizutreten.', joinInvalid: 'Dieser Einladungslink ist ungültig oder abgelaufen.', joinDone: 'Du bist {org} beigetreten.',
    joinSignup: 'Konto erstellen und beitreten', joinSignin: 'Anmelden und beitreten', signupJoining: 'Du trittst {org} als {role} bei. Es wird kein neuer Workspace erstellt.',
    noEmailNote: 'Diese App kann keine E-Mails senden, daher gibt es keine E-Mail-Verifizierung und kein Zurücksetzen des Passworts. Wer sein Passwort vergisst, braucht ein neues Konto und einen neuen Einladungslink.',
    forgotLink: 'Passwort vergessen?', forgotTitle: 'Passwort zurücksetzen', forgotBody: 'Gib deine E-Mail ein. Falls ein Konto existiert, senden wir einen Link, der eine Stunde gültig ist.', forgotSend: 'Link senden', forgotSent: 'Falls zu dieser E-Mail ein Konto existiert, ist ein Link unterwegs.',
    resetTitle: 'Neues Passwort wählen', resetNewPw: 'Neues Passwort', resetSave: 'Passwort speichern', resetDone: 'Passwort geändert. Du kannst dich jetzt anmelden.', resetInvalid: 'Dieser Link ist ungültig oder abgelaufen.',
    verifyCheck: 'Prüfe dein Postfach und öffne den Bestätigungslink, um die Anmeldung abzuschließen.', verifiedOk: 'E-Mail bestätigt. Du kannst dich anmelden.', verifiedBad: 'Dieser Bestätigungslink ist ungültig oder abgelaufen.',
    inviteEmail: 'Per E-Mail senden an (optional)', inviteEmailSent: 'Einladung per E-Mail gesendet.', payNow: 'Online bezahlen', payPaid: 'Bezahlt', backToLogin: 'Zurück zur Anmeldung',
    footerNote: 'Hobby-Deployment auf kostenlosen Tarifen. Keine E-Mail-Verifizierung, keine Zahlungen, Daten können zurückgesetzt werden.', noPermission: 'Deine Rolle erlaubt das nicht.', demoNote: 'Gemeinsamer Beispiel-Arbeitsbereich: Die Daten sind für alle Besucher gleich und schreibgeschützt. Erstelle deinen eigenen Arbeitsbereich, um Daten zu ändern.',
  },
};
