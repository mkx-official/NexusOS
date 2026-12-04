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
  footerNote: string; noPermission: string;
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
      'Email is not verified and there is no password reset. Keep your password safe.',
      'Invoices are records plus a PDF. No online payments are processed.',
      'Do not store sensitive or personal customer data here.',
    ],
    errors: errorsEn,
    onboardTitle: 'Welcome. Your workspace is empty.', onboardSub: 'Four quick steps to get going:',
    steps: ['Add your first project or client', 'Create your first invoice', 'Mint an API key', 'Add a teammate (they must sign up first)'],
    stepsDone: 'Done',
    projectsEmpty: 'No projects yet. Add your first one below.', invoicesEmpty: 'No invoices yet. Create your first one above.',
    addProject: 'Add project / client', projectTitle: 'Project or client name', envStaging: 'Staging', envProduction: 'Production', createProject: '+ Add',
    newInvoice: 'New invoice', invDesc: 'Description', invAmount: 'Amount (USD)', invPaid: 'Paid', invPending: 'Pending', createInvoice: '+ Create invoice',
    pdfNote: 'The PDF supports Latin characters only.',
    teamTitle: 'Team', teamSub: 'Members of', memberEmail: 'Email of a registered user', addMember: '+ Add', remove: 'REMOVE', you: 'you',
    roles: { ADMIN: 'Admin', MANAGER: 'Manager', CLIENT: 'Client' },
    memberHint: 'No invite emails are sent. Ask your teammate to sign up first, then add their email here.',
    membersReadOnly: 'Only admins can add or remove members.',
    dangerTitle: 'Delete my account', dangerBody: 'Removes your login and every workspace where you are the only member, with all its data. This cannot be undone.',
    dangerPassword: 'Confirm with your password', dangerBtn: 'Delete account', dangerConfirm: 'Delete your account and its data for good?',
    footerNote: 'Hobby deployment on free tiers. No email verification, no payments, data may be reset.', noPermission: 'Your role cannot do this.',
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
      'البريد مش بيتأكد منه ومفيش استعادة لكلمة المرور. احتفظ بكلمة المرور.',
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
    },
    onboardTitle: 'أهلاً. مساحة العمل فاضية.', onboardSub: 'أربع خطوات سريعة تبدأ بيها:',
    steps: ['أضف أول مشروع أو عميل', 'أنشئ أول فاتورة', 'أنشئ مفتاح API', 'أضف زميل (لازم يسجل الأول)'],
    stepsDone: 'تم',
    projectsEmpty: 'مفيش مشاريع لسه. أضف أول واحد تحت.', invoicesEmpty: 'مفيش فواتير لسه. أنشئ أول واحدة فوق.',
    addProject: 'إضافة مشروع / عميل', projectTitle: 'اسم المشروع أو العميل', envStaging: 'تجريبي', envProduction: 'إنتاج', createProject: '+ إضافة',
    newInvoice: 'فاتورة جديدة', invDesc: 'الوصف', invAmount: 'المبلغ (دولار)', invPaid: 'مدفوعة', invPending: 'قيد المعالجة', createInvoice: '+ إنشاء فاتورة',
    pdfNote: 'ملف PDF بيدعم الحروف اللاتينية بس.',
    teamTitle: 'الفريق', teamSub: 'أعضاء', memberEmail: 'بريد مستخدم مسجل', addMember: '+ إضافة', remove: 'إزالة', you: 'أنت',
    roles: { ADMIN: 'مدير', MANAGER: 'مشرف', CLIENT: 'عميل' },
    memberHint: 'مفيش رسائل دعوة بتتبعت. خلّي زميلك يسجل الأول وبعدين أضف بريده هنا.',
    membersReadOnly: 'المديرين بس هما اللي يضيفوا أو يشيلوا أعضاء.',
    dangerTitle: 'حذف حسابي', dangerBody: 'بيمسح حسابك وأي مساحة عمل إنت العضو الوحيد فيها مع كل بياناتها. مينفعش التراجع.',
    dangerPassword: 'أكّد بكلمة المرور', dangerBtn: 'حذف الحساب', dangerConfirm: 'تحذف حسابك وبياناته نهائياً؟',
    footerNote: 'نشر تجريبي على خدمات مجانية. مفيش تأكيد بريد ولا دفع، والبيانات ممكن تتصفر.', noPermission: 'دورك مش بيسمح بكده.',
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
      'Die E-Mail wird nicht verifiziert und es gibt kein Zurücksetzen des Passworts. Bewahre dein Passwort sicher auf.',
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
    },
    onboardTitle: 'Willkommen. Dein Workspace ist leer.', onboardSub: 'Vier kurze Schritte zum Start:',
    steps: ['Erstes Projekt oder ersten Kunden anlegen', 'Erste Rechnung erstellen', 'API-Schlüssel erzeugen', 'Teammitglied hinzufügen (muss sich zuerst registrieren)'],
    stepsDone: 'Erledigt',
    projectsEmpty: 'Noch keine Projekte. Lege unten das erste an.', invoicesEmpty: 'Noch keine Rechnungen. Erstelle oben die erste.',
    addProject: 'Projekt / Kunde hinzufügen', projectTitle: 'Projekt- oder Kundenname', envStaging: 'Staging', envProduction: 'Produktion', createProject: '+ Hinzufügen',
    newInvoice: 'Neue Rechnung', invDesc: 'Beschreibung', invAmount: 'Betrag (USD)', invPaid: 'Bezahlt', invPending: 'In Bearbeitung', createInvoice: '+ Rechnung erstellen',
    pdfNote: 'Das PDF unterstützt nur lateinische Zeichen.',
    teamTitle: 'Team', teamSub: 'Mitglieder von', memberEmail: 'E-Mail eines registrierten Nutzers', addMember: '+ Hinzufügen', remove: 'ENTFERNEN', you: 'du',
    roles: { ADMIN: 'Admin', MANAGER: 'Manager', CLIENT: 'Kunde' },
    memberHint: 'Es werden keine Einladungs-E-Mails verschickt. Dein Teammitglied muss sich zuerst registrieren, dann fügst du die E-Mail hier hinzu.',
    membersReadOnly: 'Nur Admins können Mitglieder hinzufügen oder entfernen.',
    dangerTitle: 'Mein Konto löschen', dangerBody: 'Entfernt dein Login und jeden Workspace, in dem du das einzige Mitglied bist, samt aller Daten. Das lässt sich nicht rückgängig machen.',
    dangerPassword: 'Mit Passwort bestätigen', dangerBtn: 'Konto löschen', dangerConfirm: 'Konto und Daten endgültig löschen?',
    footerNote: 'Hobby-Deployment auf kostenlosen Tarifen. Keine E-Mail-Verifizierung, keine Zahlungen, Daten können zurückgesetzt werden.', noPermission: 'Deine Rolle erlaubt das nicht.',
  },
};
