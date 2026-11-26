// Password rules for people who sign in with a Login ID (owner, manager,
// cashier, platform staff). Used only when a password is SET or CHANGED, so
// every existing password keeps working.
//
// Deliberately NOT a "needs a capital, a number and a symbol" rule: those
// make people write "Password@1", which is the first thing a guesser tries.
// What actually protects an account is length, and refusing the passwords
// that guessers try first:
//   * at least 8 characters (6 for a cashier, see below) and at most 72 - the
//     limit of bcrypt
//   * not a very common password (or a common one with digits/symbols added)
//   * not repeated or in a row ("aaaaaaaa", "12345678", "qwertyui")
//   * does not contain the Login ID, the person's name, the e-mail name, the
//     company's name or company code, or the product name

export interface PasswordContext {
  loginId?: string | null;
  name?: string | null;
  email?: string | null;
  companyName?: string | null;
  companyCode?: string | null;
}

export const PASSWORD_MIN_LENGTH = 8;
// A cashier signs in many times a day at a busy counter and can only do what
// the branch allows, so the shortest allowed password is 6 characters. That is
// still safe because the blocklist below removes every password a guesser
// would try first, and wrong tries are slowed to a few per hour (see
// auth.service). Everyone else (owner, manager, controller, platform staff,
// customers with a wallet) keeps 8.
export const CASHIER_PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_BYTES = 72;

export function passwordMinLength(role?: string | null): number {
  return role === "cashier" ? CASHIER_PASSWORD_MIN_LENGTH : PASSWORD_MIN_LENGTH;
}

// Passwords seen at the top of every breach list, plus words this product's
// users are likely to pick. Compared after lower-casing and after common
// look-alike swaps (@ -> a, 0 -> o, 1 -> i, 3 -> e, $ -> s, 5 -> s, 7 -> t).
const COMMON = new Set(
  `
password passw0rd password1 password12 password123 password1234 pass1234 pass12345 passcode
123456 1234567 12345678 123456789 1234567890 12345678910 0123456789 987654321 87654321 9876543210
11111111 111111111 1111111111 00000000 000000000 0000000000 12341234 11223344 1234abcd abcd1234
112233 123321 159753 147258 258369 789456 369258 741852 852456 135790 246810 102030 123654 321654 520520 100000 pass12 qwe123 asd123 qaz123 zxc123 a1b2c3 1a2b3c abc111 aaa111 1q2w3e 654123 987123
qwerty qwerty1 qwerty12 qwerty123 qwertyui qwertyuiop qwerty1234 asdfghjk asdfghjkl asdf1234 zxcvbnm zxcvbnm1
1q2w3e4r 1q2w3e4r5t 1qaz2wsx 1qazxsw2 q1w2e3r4 qazwsxedc zaq12wsx
iloveyou iloveyou1 iloveu loveyou letmein letmein1 welcome welcome1 welcome123 admin admin123 admin1234 administrator
login login123 master monkey dragon sunshine princess football baseball superman batman shadow trustno1 changeme changeme123
abc123 abc12345 abcd1234 abcdefgh abcdefg1 test test123 test1234 testing demo demo123 guest guest123 user user123 root root123
secret secret123 default temp temp123 temporary newpassword newpass123 mypassword mypassword1 yourpassword
gameon gameon1 gameon12 gameon123 gameon1234 gameon@123 gameonindia gameonplay funova funova123 zoopup zoopup123
arcade arcade123 cashier cashier123 manager manager123 owner owner123 staff staff123 store store123 shop shop123 pos pos123 billing
india india123 india1234 bharat bharat123 jaishreeram jaishriram omnamahshivaya radhakrishna krishna krishna123 ganesh ganesh123 shiva shiva123
hanuman ram12345 sairam sai12345 waheguru waheguru1 satnam satnam123 rishikesh rishikesh123 dehradun uttarakhand
sachin virat dhoni rohit cricket cricket123 ipl2020 ipl2024 ipl2025 mumbai delhi delhi123 mumbai123 punjab punjab123 jalandhar jalandhar123
iloveindia iloveram ilovemom ilovedad mother father family family123 friends friend123 mynameis
india@123 admin@123 welcome@123 password@123 pass@123 test@123 qwerty@123 abc@123 user@123 manager@123 cashier@123 gameon@1234
january february march april june july august september october november december
monday tuesday wednesday thursday friday saturday sunday summer winter spring autumn
google facebook instagram whatsapp youtube amazon flipkart paytm phonepe netflix
football1 cricket1 soccer hockey tennis basketball
hello hello123 hello1234 hellohello hi123456 hithere
computer computer1 internet internet1 windows windows1 android android1 iphone iphone1 samsung samsung1
bangalore chennai kolkata hyderabad pune jaipur lucknow chandigarh
nopassword nopass noPassword1 blank
`
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase()),
);

// Words that, even with digits or symbols around them, are not a real
// password ("Password@2026", "welcome#1", "Admin2025").
const COMMON_ROOTS = new Set([
  "password",
  "passw0rd",
  "pass",
  "passcode",
  "welcome",
  "admin",
  "administrator",
  "qwerty",
  "letmein",
  "login",
  "master",
  "iloveyou",
  "changeme",
  "secret",
  "gameon",
  "funova",
  "zoopup",
  "cashier",
  "manager",
  "owner",
  "staff",
  "test",
  "demo",
  "india",
  "bharat",
  "abc",
  "user",
  "guest",
  "temp",
  "hello",
  "monkey",
  "dragon",
  "sunshine",
  "football",
  "cricket",
  "arcade",
]);

const LEET: Record<string, string> = {
  "@": "a",
  "0": "o",
  "1": "i",
  "3": "e",
  $: "s",
  "5": "s",
  "7": "t",
  "!": "i",
};
const deLeet = (s: string) => s.replace(/[@01357$!]/g, (c) => LEET[c] ?? c);

const KEYBOARD = "qwertyuiopasdfghjklzxcvbnm1234567890";
const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const reverse = (s: string) => s.split("").reverse().join("");

function isInARow(s: string, minLength: number): boolean {
  const alnum = s.replace(/[^a-z0-9]/g, "");
  if (alnum.length < minLength || alnum.length !== s.length) {
    return false;
  }
  return [KEYBOARD, ALPHABET].some(
    (seq) => seq.includes(alnum) || reverse(seq).includes(alnum),
  );
}

function isRepeated(s: string): boolean {
  if (new Set(s).size <= 2) return true; // "aaaaaaaa", "12121212", "11112222"
  for (let size = 1; size <= 4; size++) {
    if (s.length % size === 0 && s.length / size >= 2) {
      if (s.slice(0, size).repeat(s.length / size) === s) return true;
    }
  }
  return false;
}

function isCommon(lower: string): boolean {
  if (COMMON.has(lower) || COMMON.has(deLeet(lower))) return true;
  // "Password@2026", "Welcome#1", "admin12345": a common root with digits /
  // symbols stuck on the ends and nothing else of substance.
  const core = lower.replace(/^[^a-z]+|[^a-z]+$/g, "");
  const coreSwapped = deLeet(lower).replace(/^[^a-z]+|[^a-z]+$/g, "");
  return (
    (COMMON_ROOTS.has(core) || COMMON_ROOTS.has(coreSwapped)) &&
    lower.length <= core.length + 8
  );
}

function wordsOf(value?: string | null, minLen = 4): string[] {
  if (!value) return [];
  return String(value)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= minLen);
}

// Returns a short, plain message, or null when the password is fine.
export function passwordProblem(
  password: string,
  ctx: PasswordContext = {},
  role?: string | null,
): string | null {
  const minLength = passwordMinLength(role);
  if (typeof password !== "string" || password.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `Password is too long (at most ${PASSWORD_MAX_BYTES} characters).`;
  }
  const lower = password.toLowerCase();

  if (isCommon(lower)) {
    return "That password is too common and easy to guess. Choose a longer one, for example three or four random words together.";
  }
  if (isRepeated(lower) || isInARow(lower, minLength)) {
    return "That password is too easy to guess (repeated or in-a-row characters). Choose something less predictable.";
  }

  const tokens = new Set<string>([
    ...wordsOf(ctx.loginId?.split("@")[0]),
    ...wordsOf(ctx.email?.split("@")[0]),
    ...wordsOf(ctx.name),
    ...wordsOf(ctx.companyName),
    ...wordsOf(ctx.companyCode),
    "gameon",
    "funova",
  ]);
  const swapped = deLeet(lower);
  for (const t of tokens) {
    if (lower.includes(t) || swapped.includes(t)) {
      return "Password can't contain the Login ID, the person's name, the company name or the product name.";
    }
  }
  return null;
}
