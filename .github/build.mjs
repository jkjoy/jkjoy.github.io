import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

async function latestMemo() {
    const response = await fetch('https://www.imsun.org/api/v1/memos', {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const memos = await response.json();
    if (!Array.isArray(memos)) throw new Error('Unexpected memo response');

    return memos
        .filter(item => item?.status === 'public'
            && typeof item.content === 'string' && item.content.trim()
            && typeof item.time === 'string' && Number.isFinite(Date.parse(item.time)))
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))[0];
}

function escapeText(text) {
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const memo = await latestMemo().catch(error => {
    console.warn('Building without a memo:', error.message);
});
const section = memo ? `<section class="memo" id="latest-memo">
            <p class="memo-content" id="memo-content">${escapeText(memo.content)}</p>
            <p class="memo-meta" id="memo-meta">${escapeText(memo.time)}</p>
        </section>` : '';

const template = readFileSync('index.html', 'utf8');
mkdirSync('dist', { recursive: true });
copyFileSync('CNAME', 'dist/CNAME');
writeFileSync('dist/index.html', template.replace('<!-- latest-memo -->', () => section));
