import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import type { ContentType } from './constants.js';
import { createDatabase } from './db.js';
import { runMigrations } from './migrate.js';
import { hashPassword } from './security.js';

interface SeedContent {
  type: ContentType;
  category: string;
  title: string;
  summary: string;
  body: string;
  blocks?: unknown;
}

// One published synthetic article per frozen type:category pair (26 columns).
// Blocks exercise every structured block type (item 7) and image blocks.
const seedContents: SeedContent[] = [
  { type: 'school', category: 'overview', title: '合成：学校概况', summary: '虚构学校介绍，用于本地联调。', body: '这是合成数据，不代表学校正式发布内容。', blocks: [
    { type: 'heading', level: 2, text: '学校简介' },
    { type: 'paragraph', text: '本内容为本地开发与联调生成的合成数据，仅用于验证结构化内容渲染。' },
    { type: 'image', url: 'https://example.invalid/synthetic-school.jpg', caption: '合成校园示意图（占位）', alt: '合成校园' },
  ]},
  { type: 'school', category: 'head_message', title: '合成：校长寄语', summary: '虚构校长致辞。', body: '合成寄语正文。', blocks: [
    { type: 'paragraph', text: '欢迎来到成都外国语学校国际部（合成演示文案）。' },
    { type: 'heading', level: 3, text: '以世界眼光，做中国学问（合成）' },
  ]},
  { type: 'school', category: 'mission', title: '合成：办学使命', summary: '虚构使命陈述。', body: '合成使命正文。' },
  { type: 'school', category: 'history', title: '合成：学校沿革', summary: '虚构发展时间线。', body: '合成历史正文。', blocks: [
    { type: 'timeline', items: [
      { date: '1989', title: '建校（合成）', description: '虚构里程碑。' },
      { date: '2000', title: '国际课程起步（合成）' },
      { date: '2026', title: '数字化校园（合成）' },
    ]},
  ]},
  { type: 'school', category: 'faculty', title: '合成：师资队伍', summary: '虚构师资介绍。', body: '合成师资正文。', blocks: [
    { type: 'table', headers: ['学科', '人数（合成）', '资质'], rows: [['AP 经济', '3', '硕士及以上'], ['托福', '2', 'TESOL']] },
  ]},
  { type: 'school', category: 'partnerships', title: '合成：合作院校', summary: '虚构合作关系。', body: '合成合作正文。' },
  { type: 'academics', category: 'overview', title: '合成：课程体系总览', summary: '测试课程栏目。', body: '合成课程介绍正文。', blocks: [
    { type: 'schedule', items: [
      { time: '08:00', title: '早读', location: '教学楼 A' },
      { time: '09:00', title: 'AP 微观经济' },
      { time: '14:00', title: '高等数学' },
    ]},
  ]},
  { type: 'academics', category: 'foundation', title: '合成：基础课程', summary: '虚构基础课程。', body: '合成基础课程正文。' },
  { type: 'academics', category: 'ap', title: '合成：AP 课程', summary: '虚构 AP 科目。', body: '合成 AP 正文。' },
  { type: 'academics', category: 'alevel', title: '合成：A-Level 课程', summary: '虚构 A-Level 科目。', body: '合成 A-Level 正文。' },
  { type: 'academics', category: 'subjects', title: '合成：学科设置', summary: '虚构学科列表。', body: '合成学科正文。' },
  { type: 'academics', category: 'calendar', title: '合成：校历', summary: '虚构校历安排。', body: '合成校历正文。' },
  { type: 'outcomes', category: 'counseling', title: '合成：升学指导', summary: '虚构指导流程。', body: '合成升学指导正文。' },
  { type: 'outcomes', category: 'outcomes', title: '合成：升学成果', summary: '虚构录取结果。', body: '合成升学成果正文。', blocks: [
    { type: 'table', headers: ['年份', '录取（合成）'], rows: [['2025', '虚构院校 A'], ['2026', '虚构院校 B']] },
  ]},
  { type: 'admissions', category: 'why_us', title: '合成：为什么选择我们', summary: '虚构招生卖点。', body: '合成招生正文。' },
  { type: 'admissions', category: 'application', title: '合成：申请流程', summary: '虚构申请步骤。', body: '合成申请流程正文。', blocks: [
    { type: 'timeline', items: [
      { date: '第一步', title: '在线报名' },
      { date: '第二步', title: '入学测试' },
      { date: '第三步', title: '面试与录取' },
    ]},
  ]},
  { type: 'admissions', category: 'requirements', title: '合成：报名要求', summary: '虚构报名条件。', body: '合成要求正文。' },
  { type: 'admissions', category: 'fees', title: '合成：费用说明', summary: '虚构费用。', body: '合成费用正文。' },
  { type: 'admissions', category: 'faq', title: '合成：招生常见问题', summary: '测试招生栏目。', body: '合成招生问答。', blocks: [
    { type: 'faq', items: [
      { question: '是否需要托福成绩？（合成）', answer: '本条目为合成演示，不代表真实招生政策。' },
      { question: '可以插班吗？（合成）', answer: '合成答案，仅供联调。' },
    ]},
  ]},
  { type: 'admissions', category: 'consultation', title: '合成：咨询预约', summary: '虚构咨询入口说明。', body: '合成咨询正文。' },
  { type: 'campus', category: 'clubs', title: '合成：学生社团', summary: '虚构社团列表。', body: '合成社团正文。' },
  { type: 'campus', category: 'boarding', title: '合成：寄宿生活', summary: '虚构寄宿介绍。', body: '合成寄宿正文。' },
  { type: 'campus', category: 'facilities', title: '合成：校园设施', summary: '测试校园栏目。', body: '合成校园设施正文。', blocks: [
    { type: 'image', url: 'https://example.invalid/synthetic-facility.jpg', caption: '合成图书馆（占位）' },
  ]},
  { type: 'news', category: 'updates', title: '合成新闻：联调通知', summary: '合成新闻。', body: '这是一条合成新闻。' },
  { type: 'contact', category: 'contact', title: '合成：联系我们', summary: '测试联系栏目。', body: '合成联系方式页面，不包含真实联系人。' },
  { type: 'student_union', category: 'overview', title: '合成：学生会', summary: '测试学生会栏目。', body: '合成学生会正文。' },
];

const roles = ['editor', 'reviewer', 'admissions', 'admin'] as const;

export async function seed(db: Awaited<ReturnType<typeof createDatabase>>, nodeEnv: string): Promise<Record<string, string>> {
  if (nodeEnv === 'production') throw new Error('Production seed is forbidden');
  if (nodeEnv !== 'local' && nodeEnv !== 'staging') throw new Error('Seed is only allowed in local/staging');

  await db.exec(`
    TRUNCATE activity_registrations, activities, media_assets, user_category_grants,
             idempotency_keys, inquiries, audit_events, content_revisions, contents, sessions, user_roles, users CASCADE
  `);

  const credentials: Record<string, string> = {};
  const userIds: Record<(typeof roles)[number], string> = {
    editor: '',
    reviewer: '',
    admissions: '',
    admin: '',
  };

  for (const role of roles) {
    const id = randomUUID();
    const password = randomBytes(12).toString('base64url');
    credentials[role] = password;
    userIds[role] = id;
    await db.query(
      'INSERT INTO users (id, username, password_hash) VALUES ($1, $2, $3)',
      [id, `demo-${role}`, await hashPassword(password)],
    );
    await db.query('INSERT INTO user_roles (user_id, role) VALUES ($1, $2)', [id, role]);
  }

  // Give the editor grants on a subset of columns (item 10) to demonstrate
  // column-level authorization; admin/reviewer are unrestricted by role.
  // `school:history` is included because the B-side live integration test
  // (apps/miniapp/test/workflows.integration.ts WP-03) creates a school/history
  // draft through the editor account; the rest stay ungranted so the 403 path
  // remains demonstrable.
  const editorGrants: Array<[ContentType, string]> = [
    ['news', 'updates'],
    ['campus', 'facilities'],
    ['student_union', 'overview'],
    ['school', 'history'],
  ];
  for (const [type, category] of editorGrants) {
    await db.query(
      'INSERT INTO user_category_grants (user_id, type, category) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
      [userIds.editor, type, category],
    );
  }

  for (const [index, item] of seedContents.entries()) {
    const id = randomUUID();
    const publishedAt = new Date(Date.now() - index * 60_000);
    await db.query(
      `INSERT INTO contents
       (id, type, category, title, summary, body, blocks, status, version, author_id, reviewer_id, published_at, is_demo)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,'published',2,$8,$9,$10,true)`,
      [
        id, item.type, item.category, item.title, item.summary, item.body,
        item.blocks ? JSON.stringify(item.blocks) : null,
        userIds.editor, userIds.reviewer, publishedAt,
      ],
    );
    await db.query(
      `INSERT INTO content_revisions (id, content_id, version, snapshot, actor_id)
       VALUES ($1, $2, 1, $3::jsonb, $4)`,
      [randomUUID(), id, JSON.stringify({ ...item, status: 'draft', version: 1, publishedAt: null }), userIds.editor],
    );
    await db.query(
      `INSERT INTO content_revisions (id, content_id, version, snapshot, actor_id)
       VALUES ($1, $2, 2, $3::jsonb, $4)`,
      [randomUUID(), id, JSON.stringify({ ...item, status: 'published', version: 2, publishedAt: publishedAt.toISOString() }), userIds.reviewer],
    );
  }

  // Two synthetic test activities (item 9) with one registration each.
  const activityIds: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const activityId = randomUUID();
    activityIds.push(activityId);
    const starts = new Date(Date.now() + (i + 1) * 7 * 86_400_000);
    const ends = new Date(starts.getTime() + 2 * 3_600_000);
    await db.query(
      `INSERT INTO activities (id, title, location, starts_at, ends_at, status, is_test)
       VALUES ($1,$2,$3,$4,$5,'scheduled',true)`,
      [activityId, `合成校园开放日 ${i + 1}`, '合成校区报告厅', starts, ends],
    );
    await db.query(
      `INSERT INTO activity_registrations (id, activity_id, test_name, test_contact, status, is_test)
       VALUES ($1,$2,$3,$4,'new',true)`,
      [randomUUID(), activityId, `合成报名${i + 1}`, `activity-test${i + 1}@example.invalid`],
    );
  }

  for (let index = 0; index < 2; index += 1) {
    await db.query(
      `INSERT INTO inquiries (id, kind, test_name, test_contact, message, is_test)
       VALUES ($1, 'consultation', $2, $3, $4, true)`,
      [
        randomUUID(),
        `合成测试${index + 1}`,
        `test${index + 1}@example.invalid`,
        '仅用于本地/测试环境联调的虚构咨询。',
      ],
    );
  }
  return credentials;
}

async function main(): Promise<void> {
  const requested = process.argv[2];
  const config = loadConfig();
  if (!requested || requested !== config.nodeEnv) {
    throw new Error(`Seed environment mismatch: command=${requested ?? 'missing'} config=${config.nodeEnv}`);
  }
  const db = await createDatabase(config.databaseUrl);
  try {
    await runMigrations(db);
    const credentials = await seed(db, config.nodeEnv);
    process.stdout.write(`${JSON.stringify({ environment: config.nodeEnv, credentials }, null, 2)}\n`);
  } finally {
    await db.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Seed failed'}\n`);
    process.exitCode = 1;
  });
}
