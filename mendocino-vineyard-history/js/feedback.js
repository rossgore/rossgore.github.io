// feedback.js: links to the reader feedback form, with the site and the page filled in.
// The form is a Google Form. Each field below is the form's id for one question.

import { html } from './util.js';

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScYh-4gW9iJX_fvBXa5RucgagabbGV433x0F5XL77ZFZqfsbg/viewform';
const FIELD = { site: 'entry.1419540465', subject: 'entry.1489718508', page: 'entry.1658473546' };
const SITE = 'Mendocino Vineyard History';

// The form address for the page now on screen. The subject is the name of the record the page is about.
export function feedbackUrl(subject = '') {
  const p = new URLSearchParams({ usp: 'pp_url', [FIELD.site]: SITE });
  if (subject) p.set(FIELD.subject, subject);
  p.set(FIELD.page, location.href);
  return `${FORM}?${p}`;
}

// The box shown at the foot of a vineyard, label, person, or company page.
export function feedbackBox(name, kind) {
  return html`<section class="section feedback" aria-labelledby="feedback-title">
    <h2 id="feedback-title">Help keep this page current</h2>
    <p>
      Do you know of a page that adds to or corrects the record for ${name}? Send the link. The form opens in a new tab with this
      ${kind} already filled in.
    </p>
    <p><a class="btn btn--primary" href="${feedbackUrl(`${name} (${kind})`)}" target="_blank" rel="noopener">Suggest a source or correction</a></p>
  </section>`;
}
