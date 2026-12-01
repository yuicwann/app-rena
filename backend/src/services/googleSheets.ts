import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { AppError } from '../shared/errors';
import { Logger } from '../shared/logger';

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface QuizSpreadsheetRow {
  submittedAt: string;
  studentName: string;
  className: string;
  attemptNumber: number;
  score: number;
  correct: number;
  wrong: number;
  unanswered: number;
  total: number;
  answers: readonly (number | null)[];
}

export interface StudentRegistrationRow {
  registeredAt: string;
  studentName: string;
  className: string;
}

export interface StudentRosterInput {
  studentName: string;
  className: string;
  registeredAt: string;
  quizScores: readonly number[];
  lastQuizScore: number | null;
  lastQuizAt?: string | null;
}

export interface StudentRosterSummaryRow {
  no: number;
  studentName: string;
  className: string;
  registeredAt: string;
  totalAttempts: number;
  averageScore: number | '-';
  lastAttemptDisplay: string;
}

export const ROSTER_HEADERS = [
  'No',
  'Nama Siswa',
  'Kelas',
  'Waktu Daftar',
  'Total Percobaan',
  'Rata-rata Kuis',
  'Percobaan Terakhir',
];

export function summarizeStudentRoster(
  students: readonly StudentRosterInput[],
  targetClassName: string
): StudentRosterSummaryRow[] {
  const normalizedTarget = targetClassName.trim().toLowerCase();
  const filtered = students
    .filter((s) => s.className.trim().toLowerCase() === normalizedTarget)
    .sort((a, b) => a.studentName.localeCompare(b.studentName, 'id'));

  return filtered.map((s, idx) => {
    const totalAttempts = s.quizScores.length;
    const averageScore =
      totalAttempts > 0
        ? Number(
            (
              s.quizScores.reduce((sum, score) => sum + score, 0) /
              totalAttempts
            ).toFixed(1)
          )
        : '-';
    const lastAttemptDisplay =
      s.lastQuizScore !== null && totalAttempts > 0
        ? s.lastQuizAt
          ? `${s.lastQuizScore} (Percobaan #${totalAttempts} - ${s.lastQuizAt})`
          : `${s.lastQuizScore} (Percobaan #${totalAttempts})`
        : 'Belum ujian';

    return {
      no: idx + 1,
      studentName: sanitizeSpreadsheetCell(s.studentName),
      className: sanitizeSpreadsheetCell(targetClassName),
      registeredAt: s.registeredAt || '-',
      totalAttempts,
      averageScore,
      lastAttemptDisplay,
    };
  });
}

export function buildCombinedRosterTable(
  students: readonly StudentRosterInput[],
  classNames: readonly string[] = ['XI TAV 1', 'XI TAV 2']
): (string | number)[][] {
  const rows: (string | number)[][] = [];

  classNames.forEach((clsName, clsIdx) => {
    if (clsIdx > 0) {
      rows.push(['', '', '', '', '', '', '']);
    }
    const summaryRows = summarizeStudentRoster(students, clsName);
    rows.push([
      `DAFTAR SISWA TERDAFTAR - KELAS ${clsName.toUpperCase()} (${summaryRows.length} Siswa)`,
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
    rows.push([...ROSTER_HEADERS]);

    if (summaryRows.length === 0) {
      rows.push(['-', `Belum ada siswa terdaftar di ${clsName}`, clsName, '-', 0, '-', 'Belum ujian']);
    } else {
      for (const r of summaryRows) {
        rows.push([
          r.no,
          r.studentName,
          r.className,
          r.registeredAt,
          r.totalAttempts,
          r.averageScore,
          r.lastAttemptDisplay,
        ]);
      }
    }
  });

  return rows;
}

export const SHEET_HEADERS = [
  'Waktu',
  'Nama Siswa',
  'Kelas',
  'Status',
  'Percobaan',
  'Nilai Kuis',
  'Benar',
  'Salah',
  'Kosong',
  'Total Soal',
  'Detail Jawaban / Keterangan',
];

export function sanitizeSpreadsheetCell(value: string): string {
  const trimmed = value.trim();
  return /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
}

export class GoogleSheetsService {
  private cachedToken: { token: string; expiresAtMs: number } | null = null;
  private cachedKey: ServiceAccountKey | null = null;

  constructor(
    private credentialsPath: string | undefined,
    private spreadsheetId: string | undefined,
    private range: string,
    private logger: Logger
  ) {}

  isConfigured(): boolean {
    return Boolean(this.credentialsPath?.trim() && this.spreadsheetId?.trim());
  }

  async appendQuizResult(row: QuizSpreadsheetRow): Promise<{ updatedRange?: string }> {
    if (!this.credentialsPath?.trim() || !this.spreadsheetId?.trim()) {
      throw new AppError(
        'INTERNAL',
        500,
        'Konfigurasi Google Spreadsheet belum lengkap di environment server.'
      );
    }

    const accessToken = await this.getAccessToken();
    await this.ensureHeaders(accessToken);

    const formattedAnswers = row.answers
      .map((ans, idx) => `${idx + 1}:${ans === null ? '-' : String.fromCharCode(65 + ans)}`)
      .join(', ');

    const values = [
      [
        row.submittedAt,
        sanitizeSpreadsheetCell(row.studentName),
        sanitizeSpreadsheetCell(row.className),
        'Selesai Kuis',
        row.attemptNumber,
        row.score,
        row.correct,
        row.wrong,
        row.unanswered,
        row.total,
        formattedAnswers,
      ],
    ];

    return this.appendValues(accessToken, values);
  }

  async appendStudentRegistration(row: StudentRegistrationRow): Promise<{ updatedRange?: string }> {
    if (!this.credentialsPath?.trim() || !this.spreadsheetId?.trim()) {
      throw new AppError(
        'INTERNAL',
        500,
        'Konfigurasi Google Spreadsheet belum lengkap di environment server.'
      );
    }

    const accessToken = await this.getAccessToken();
    await this.ensureHeaders(accessToken);

    const values = [
      [
        row.registeredAt,
        sanitizeSpreadsheetCell(row.studentName),
        sanitizeSpreadsheetCell(row.className),
        'Terdaftar',
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
        'Akun terdaftar di aplikasi',
      ],
    ];

    return this.appendValues(accessToken, values);
  }

  async syncHeaders(): Promise<void> {
    if (!this.isConfigured()) return;
    const accessToken = await this.getAccessToken();
    this.headerChecked = false;
    await this.ensureHeaders(accessToken);
  }

  async syncStudentRoster(dbStudents: readonly StudentRosterInput[] = []): Promise<void> {
    if (!this.isConfigured()) return;
    const accessToken = await this.getAccessToken();
    const encodedId = encodeURIComponent(this.spreadsheetId!.trim());
    const mainSheet = (this.range.split('!')[0] || 'Sheet1').trim();

    // Gabungkan data siswa dari database dengan riwayat baris yang sudah ada di Sheet1!A2:K500
    const mergedMap = new Map<string, StudentRosterInput>();
    for (const s of dbStudents) {
      const key = `${s.className.trim().toLowerCase()}::${s.studentName.trim().toLowerCase()}`;
      mergedMap.set(key, {
        ...s,
        quizScores: [...s.quizScores],
      });
    }

    try {
      const logRange = encodeURIComponent(`${mainSheet}!A2:K500`);
      const logRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${logRange}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (logRes.ok) {
        const logData = (await logRes.json().catch(() => ({}))) as { values?: string[][] };
        const rows = logData.values || [];
        // Kelompokkan riwayat dari log Sheet1 untuk siswa yang belum punya record lengkap di DB
        const sheetHistory = new Map<
          string,
          {
            studentName: string;
            className: string;
            registeredAt: string;
            scores: number[];
            lastScore: number | null;
            lastAt: string | null;
          }
        >();

        for (const r of rows) {
          const ts = (r[0] || '').trim();
          const name = (r[1] || '').replace(/^'/, '').trim();
          const cls = (r[2] || '').replace(/^'/, '').trim();
          if (!name || !cls) continue;
          const key = `${cls.toLowerCase()}::${name.toLowerCase()}`;
          const entry = sheetHistory.get(key) ?? {
            studentName: name,
            className: cls,
            registeredAt: ts || '-',
            scores: [],
            lastScore: null,
            lastAt: null,
          };

          // Format 11 kolom (D=Status, E=Percobaan, F=Nilai Kuis) atau format lama 10 kolom (D=Status/Percobaan, E=Nilai Kuis)
          const rawScore11 = Number(r[5]);
          const rawScore10 = Number(r[4]);
          const parsedScore =
            r.length >= 11 && !Number.isNaN(rawScore11) && r[5] !== '-'
              ? rawScore11
              : !Number.isNaN(rawScore10) && r[4] !== '-' && r[3] !== 'Terdaftar'
              ? rawScore10
              : null;

          if (parsedScore !== null) {
            entry.scores.push(parsedScore);
            entry.lastScore = parsedScore;
            entry.lastAt = ts || entry.lastAt;
          }
          sheetHistory.set(key, entry);
        }

        for (const [key, entry] of sheetHistory.entries()) {
          const existing = mergedMap.get(key);
          if (!existing) {
            mergedMap.set(key, {
              studentName: entry.studentName,
              className: entry.className,
              registeredAt: entry.registeredAt,
              quizScores: entry.scores,
              lastQuizScore: entry.lastScore,
              lastQuizAt: entry.lastAt,
            });
          } else if (existing.quizScores.length === 0 && entry.scores.length > 0) {
            mergedMap.set(key, {
              ...existing,
              quizScores: entry.scores,
              lastQuizScore: entry.lastScore,
              lastQuizAt: entry.lastAt,
            });
          }
        }
      }
    } catch {
      // Lanjutkan dengan data database jika gagal membaca log lama
    }

    const allStudents = Array.from(mergedMap.values());
    const combinedRows = buildCombinedRosterTable(allStudents, ['XI TAV 1', 'XI TAV 2']);
    // Tambahkan baris kosong di bawah untuk membersihkan sisa baris lama jika jumlah siswa berkurang
    const paddedCombined = [
      ...combinedRows,
      ...Array.from({ length: 10 }, () => ['', '', '', '', '', '', '']),
    ];

    // 1. Tulis tabel rekap gabungan di sebelah kanan Sheet1 (M1:S)
    const sideRange = encodeURIComponent(`${mainSheet}!M1:S${paddedCombined.length}`);
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${sideRange}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: paddedCombined }),
        signal: AbortSignal.timeout(8000),
      }
    );

    // 2. Pastikan tab khusus 'XI TAV 1' dan 'XI TAV 2' juga tersedia & terisi
    await this.ensureAndWriteClassTabs(accessToken, encodedId, allStudents, [
      'XI TAV 1',
      'XI TAV 2',
    ]);
  }

  private async ensureAndWriteClassTabs(
    accessToken: string,
    encodedId: string,
    allStudents: readonly StudentRosterInput[],
    classNames: readonly string[]
  ): Promise<void> {
    try {
      const metaRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}?fields=sheets.properties.title`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (metaRes.ok) {
        const meta = (await metaRes.json().catch(() => ({}))) as {
          sheets?: Array<{ properties?: { title?: string } }>;
        };
        const existingTitles = new Set(
          (meta.sheets || []).map((s) => s.properties?.title || '')
        );
        const missing = classNames.filter((name) => !existingTitles.has(name));
        if (missing.length > 0) {
          await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}:batchUpdate`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                requests: missing.map((title) => ({
                  addSheet: { properties: { title } },
                })),
              }),
              signal: AbortSignal.timeout(8000),
            }
          );
        }
      }

      for (const clsName of classNames) {
        const classTable = buildCombinedRosterTable(allStudents, [clsName]);
        const paddedClassTable = [
          ...classTable,
          ...Array.from({ length: 10 }, () => ['', '', '', '', '', '', '']),
        ];
        const tabRange = encodeURIComponent(`${clsName}!A1:G${paddedClassTable.length}`);
        await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${tabRange}?valueInputOption=RAW`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ values: paddedClassTable }),
            signal: AbortSignal.timeout(8000),
          }
        );
      }
    } catch {
      // Best-effort pembuatan tab per kelas
    }
  }

  private headerChecked = false;

  private async ensureHeaders(accessToken: string): Promise<void> {
    if (this.headerChecked || !this.spreadsheetId?.trim()) return;
    try {
      const encodedId = encodeURIComponent(this.spreadsheetId.trim());
      const sheetName = (this.range.split('!')[0] || 'Sheet1').trim();
      const checkRange = encodeURIComponent(`${sheetName}!A1:K1`);
      const checkUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${checkRange}`;
      const checkRes = await fetch(checkUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (checkRes.ok) {
        const data = (await checkRes.json().catch(() => ({}))) as { values?: string[][] };
        const currentHeader = data.values?.[0] || [];
        const needsHeaderUpdate =
          currentHeader.length < SHEET_HEADERS.length ||
          currentHeader[3] !== 'Status' ||
          currentHeader[4] !== 'Percobaan';
        if (needsHeaderUpdate) {
          await fetch(`${checkUrl}?valueInputOption=RAW`, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ values: [SHEET_HEADERS] }),
            signal: AbortSignal.timeout(8000),
          });
        }
        this.headerChecked = true;
      }
    } catch {
      // Abaikan kegagalan pengecekan header agar append tetap lanjut
    }
  }

  private async appendValues(
    accessToken: string,
    values: (string | number)[][]
  ): Promise<{ updatedRange?: string }> {
    const encodedId = encodeURIComponent(this.spreadsheetId!.trim());
    const encodedRange = encodeURIComponent(this.range.trim() || 'Sheet1!A:K');
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodedId}/values/${encodedRange}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      this.logger.error({
        message: 'Gagal menyimpan data ke Google Spreadsheet',
        status: res.status,
      });
      throw new AppError('INTERNAL', 500, 'Gagal menyimpan data ke Google Spreadsheet.');
    }

    const data = (await res.json().catch(() => ({}))) as {
      updates?: { updatedRange?: string };
    };
    return { updatedRange: data.updates?.updatedRange };
  }

  private async loadServiceAccount(): Promise<ServiceAccountKey> {
    if (this.cachedKey) return this.cachedKey;
    if (!this.credentialsPath) {
      throw new AppError('INTERNAL', 500, 'Path kredensial Google tidak ditemukan di environment.');
    }

    let raw: string;
    try {
      raw = await fs.readFile(this.credentialsPath, 'utf-8');
    } catch {
      this.logger.error({ message: 'File kredensial Google Service Account tidak dapat dibaca.' });
      throw new AppError('INTERNAL', 500, 'File kredensial Google Service Account tidak dapat diakses.');
    }

    let parsed: Partial<ServiceAccountKey>;
    try {
      parsed = JSON.parse(raw) as Partial<ServiceAccountKey>;
    } catch {
      throw new AppError('INTERNAL', 500, 'Format file kredensial Google Service Account tidak valid.');
    }

    if (!parsed.client_email || !parsed.private_key) {
      throw new AppError('INTERNAL', 500, 'Kredensial Google Service Account tidak memiliki client_email atau private_key.');
    }

    this.cachedKey = {
      client_email: parsed.client_email,
      private_key: parsed.private_key,
      token_uri: parsed.token_uri || 'https://oauth2.googleapis.com/token',
    };
    return this.cachedKey;
  }

  private async getAccessToken(): Promise<string> {
    const nowMs = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAtMs - 60_000 > nowMs) {
      return this.cachedToken.token;
    }

    const key = await this.loadServiceAccount();
    const tokenUri = key.token_uri || 'https://oauth2.googleapis.com/token';
    const iat = Math.floor(nowMs / 1000);
    const exp = iat + 3600;

    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        iss: key.client_email,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: tokenUri,
        iat,
        exp,
      })
    ).toString('base64url');

    const unsigned = `${header}.${payload}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    const signature = signer.sign(key.private_key, 'base64url');
    const assertion = `${unsigned}.${signature}`;

    const res = await fetch(tokenUri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }).toString(),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      this.logger.error({
        message: 'Gagal meminta OAuth2 token Google Service Account',
        status: res.status,
      });
      throw new AppError('INTERNAL', 500, 'Gagal melakukan autentikasi ke layanan Google.');
    }

    const tokenData = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!tokenData.access_token) {
      throw new AppError('INTERNAL', 500, 'Respons token Google tidak valid.');
    }

    this.cachedToken = {
      token: tokenData.access_token,
      expiresAtMs: nowMs + (tokenData.expires_in ?? 3600) * 1000,
    };

    return tokenData.access_token;
  }
}
