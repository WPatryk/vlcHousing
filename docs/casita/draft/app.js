(function app() {
  const data = window.CASITA;
  const {budget, shopping, calendar, nextSteps, papers, settleUp, addExpense, nav, coRobimy} = data;
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#overlay');
  const state = {
    screen: 'dzis', order: [...data.todayBlocks.defaultOrder],
    expenses: [...budget.recentExpenses], products: structuredClone([...shopping.toBuy, ...shopping.boughtToday]),
    todos: structuredClone(data.todos), documents: structuredClone(papers.appointment.checklist),
    ideas: structuredClone(coRobimy.ideas), films: structuredClone(coRobimy.films), restaurants: structuredClone(coRobimy.restaurants),
    expanded: new Set(), shop: '', person: 'patryk', task: data.todos.find(item => item.checklist).id,
    isTaskOpen: false, isDoneOpen: false, padronBack: 'dokumenty',
    coView: 'pomysly', ideaType: '', isBeenOpen: false, isWatchedOpen: false, isVisitedOpen: false
  };
  state.products.slice(shopping.toBuy.length).forEach(item => { item.isBought = true; });

  const paths = {
    dzis: '<path d="M4 11.5 12 5l8 6.5M6 10v9.5h12V10"/><path d="M10 19.5v-3a2 2 0 0 1 4 0v3"/>',
    pieniadze: '<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5"/><path d="M5.5 6.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 10.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 14.5v3c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-3"/>',
    zakupy: '<path d="M4 10h16l-1.6 8.3a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7Z"/><path d="M8 10a4 4 0 0 1 8 0M9.5 13.5v3M14.5 13.5v3"/>',
    kalendarz: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><path d="m12 13 2 2-2 2-2-2Z" fill="currentColor"/>',
    zadania: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="m7.5 9 1.5 1.5 2.5-2.5M14 9.5h2.5M7.5 15l1.5 1.5 2.5-2.5M14 15.5h2.5"/>',
    corobimy: '<path d="M5.5 15a6.5 6.5 0 0 1 13 0M12 4.5v2M5.8 8.3l1.4 1.4M18.2 8.3l-1.4 1.4M3.5 15h17"/><path d="M5 19c1.2 0 1.8-.9 3.5-.9s2.3.9 3.5.9 1.8-.9 3.5-.9 2.3.9 3.5.9"/>',
    dokumenty: '<path d="M6.5 3.5H14l4 4v13H6.5Z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/>',
    zwierzeta: '<path d="M5 10V4.5l4 3h6l4-3V10"/><path d="M5 10c0 5 3 8.5 7 8.5s7-3.5 7-8.5M3 14.5l3 .5M21 14.5l-3 .5"/><path d="m12 13.2 1 1-1 1-1-1Z" fill="currentColor"/><circle cx="9.3" cy="11.5" r=".9" fill="currentColor"/><circle cx="14.7" cy="11.5" r=".9" fill="currentColor"/>',
    ustawienia: '<path d="M4.5 7h9.5M18 7h1.5M4.5 12h3M11.5 12h8M4.5 17h7.5M16 17h3.5"/><circle cx="16" cy="7" r="2"/><circle cx="9.5" cy="12" r="2"/><circle cx="14" cy="17" r="2"/>',
    menu: '<rect x="4" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6"/><path d="m16.6 14.2 2.4 2.4-2.4 2.4-2.4-2.4Z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    next: '<path d="m9.5 6 6 6-6 6"/>', back: '<path d="m14.5 6-6 6 6 6"/>',
    up: '<path d="m6 14.5 6-6 6 6"/>', down: '<path d="m6 9.5 6 6 6-6"/>',
    close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
    pin: '<path d="M18.5 10c0 4.8-6.5 10.5-6.5 10.5S5.5 14.8 5.5 10a6.5 6.5 0 1 1 13 0Z"/><path d="m12 8 2 2-2 2-2-2Z" fill="currentColor"/>',
    external: '<path d="M13.5 4.5h6v6M19.5 4.5l-8 8M17.5 13.5v4a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    person: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    film: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4Z"/><path d="M14.5 7v2M14.5 11v2M14.5 15v2"/>',
    restauracja: '<circle cx="13.5" cy="12" r="5.5"/><path d="M4 4v5.5a2 2 0 0 0 2 2V20M6 4v5M20.5 4c-1.4 1-2 3-2 6.5h2V20"/>',
    tv: '<rect x="3.5" y="5.5" width="17" height="11.5" rx="2.5"/><path d="M8.5 20.5h7M12 17v3.5"/><path d="m10.5 9 3.5 2.2-3.5 2.2Z" fill="currentColor"/>',
    jedzenie: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M9 4.5c-1 1.2 1 1.8 0 3.5M15 4.5c-1 1.2 1 1.8 0 3.5M12 3.5c-1 1.2 1 1.8 0 3.5"/>',
    targ: '<path d="m4 9 1.5-4.5h13L20 9M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0M5.5 11.5v8h13v-8M10 19.5v-4h4v4"/>',
    wycieczka: '<path d="M12 3.5v13M12 4.5 18.5 15H12M10 7l-4 8h4M3.5 17.5h17l-2.2 3H5.7Z"/>',
    kultura: '<path d="M3.5 10h17L12 4.5ZM5.5 10v10M18.5 10v10M3.5 20h17M10 20v-5.5a2 2 0 0 1 4 0V20"/>',
    ruch: '<circle cx="6.5" cy="16" r="3.5"/><circle cx="17.5" cy="16" r="3.5"/><path d="M6.5 16 10 9h5.5l2 7M10 9l2.5 7H6.5M8.5 6.5H11M15.5 9l-1-2.5h2"/>',
    wydarzenie: '<path d="m12 4 2 5.8 5.5 2.2-5.5 2.2L12 20l-2-5.8L4.5 12 10 9.8Z"/>',
    rachunek: '<path d="M6.5 3.5h11v17l-2-1.3-1.8 1.3-1.7-1.3-1.7 1.3-1.8-1.3-2 1.3Z"/><path d="M9.5 8.5h5M9.5 12h5M9.5 15.5h3"/>'
  };
  Object.assign(paths, {zadanie: paths.zadania, kot: paths.zwierzeta, pomysl: paths.corobimy, wydatek: paths.pieniadze, produkt: paths.zakupy});
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);
  const number = new Intl.NumberFormat('pl-PL', {maximumFractionDigits:2, useGrouping:'always'});
  const twoDecimals = new Intl.NumberFormat('pl-PL', {minimumFractionDigits:2, maximumFractionDigits:2, useGrouping:'always'});
  const euro = amount => `${(Number.isInteger(amount) ? number : twoDecimals).format(amount)} €`;
  const balanceEuro = amount => `${twoDecimals.format(amount)} €`;
  const pln = amount => `${number.format(amount)} zł`;
  const dateValue = date => new Date(`${date}T12:00:00`);
  const formatDate = (date, options) => new Intl.DateTimeFormat('pl-PL', options).format(dateValue(date));
  const shortDate = date => formatDate(date, {day:'2-digit',month:'2-digit'});
  const dayDate = date => `${formatDate(date,{weekday:'short'})} ${shortDate(date)}`;
  const isoDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const addDays = (date, days) => { const value = dateValue(date); value.setDate(value.getDate() + days); return isoDate(value); };
  const person = id => data.people[id].name;
  const who = id => id === 'oboje' ? 'oboje' : person(id);
  const label = id => nav.labels[id] ?? nav.topMenu.find(item => item.id === id)?.label ?? ({zadania:'Zadania'})[id];
  const payer = id => addExpense.payers.find(item => item.id === id)?.label;
  const activeTasks = () => state.todos.filter(item => !item.done);
  const dateOrder = (a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
  const openProducts = () => state.products.filter(item => !item.isBought);
  const button = (title, action, value, classes = 'button', current = '') =>
    `<button type="button" class="${classes}" data-action="${action}" data-value="${esc(value)}" ${current}>${title}</button>`;
  const go = (title, screen, classes) => button(title, 'go', screen, classes);
  const add = (title, classes = 'button primary') => button(`${icon('plus')}${title}`, 'add', 'wydatek', classes);
  const heading = (title, subtitle = '', action = '') => `<header class="page-heading"><div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${action}</header>`;
  const meter = (value, max, title) => `<span class="meter${value > max ? ' is-warn' : ''}" role="meter" aria-label="${esc(title)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(value,max)}"><span style="--fill:${Math.min(value / max * 100, 100)}%"></span></span>`;
  const tag = (title, style = '') => `<span class="tag ${style}">${esc(title)}</span>`;
  const tiles = (extra = '') => `<div class="tiles ${extra}" aria-hidden="true"><i class="t-wash"></i><i class="t-ink"></i><i class="t-dot"></i></div>`;
  const tileIcon = (name, extra = '') => `<span class="tile-icon ${extra}" aria-hidden="true">${icon(name)}</span>`;
  const stamp = (title, date) => `<span class="stamp" aria-hidden="true"><b>${esc(title)}</b>${date ? `<small>${shortDate(date)}</small>` : ''}</span>`;
  const switcher = (options, action = 'go', current = state.screen) => `<div class="switch">${options.map(([id,title]) =>
    button(title, action, id, '', current === id ? 'aria-current="page"' : '')).join('')}</div>`;
  const financeSwitch = () => switcher([['pieniadze','Budżet miesiąca'],['rozliczenie','Rozliczenie']]);
  const plannerSwitch = () => switcher(nav.calendarViews.map(view => [view.id, view.label]));
  const dayTiles = () => `<div class="day-tiles" role="meter" aria-label="Upływ miesiąca" aria-valuemin="0" aria-valuemax="${budget.daysInMonth}" aria-valuenow="${budget.dayOfMonth}" aria-valuetext="${budget.dayOfMonth} z ${budget.daysInMonth} dni">${Array.from({length:budget.daysInMonth}, (_,index) =>
    `<i class="${index + 1 < budget.dayOfMonth ? 'past' : index + 1 === budget.dayOfMonth ? 'now' : ''}"></i>`).join('')}</div>`;

  function eventList() {
    const events = calendar.events.filter(entry => entry.kind !== 'zadanie' || !state.todos.some(todo =>
      todo.title === entry.title && todo.date === entry.date));
    const planned = state.ideas.filter(idea => idea.plannedFor && !idea.done).map(idea =>
      ({date:idea.plannedFor, time:'', title:idea.title, for:'oboje', kind:'wydarzenie', target:'corobimy'}));
    return [...events, ...planned, ...activeTasks().filter(todo => todo.date).map(todo => ({...todo,time:'',kind:'zadanie'}))].sort(dateOrder);
  }
  const target = entry => entry.target ?? (entry.kind === 'dokumenty' ? 'padron' : 'kalendarz');

  function plaque(title, subtitle) {
    return `<div class="plaque"><h1>${title}</h1><p>${subtitle}</p></div>`;
  }

  function todayScreen() {
    const upcoming = addDays(data.today, 7);
    const week = eventList().filter(entry => entry.date >= data.today && entry.date < upcoming);
    const products = openProducts();
    const contents = {
      tydzien: ['kalendarz', `<div class="agenda-mini">${week.map(entry =>
        go(`<time datetime="${entry.date}">${shortDate(entry.date)}</time><span class="kind-dot ${entry.kind}">${icon(entry.kind)}</span><strong>${esc(entry.title)}</strong>`, target(entry), 'plain-button')).join('')}</div>`],
      budzet: ['pieniadze', go(`<span class="figure">${euro(budget.left)}</span><span class="figure-label">Zostało na ten miesiąc</span><span class="budget-day"><span>Można jeszcze wydać dziennie</span><strong class="amount">${euro(budget.perDayLeft)}</strong></span>${dayTiles()}<small class="meter-note">${budget.dayOfMonth} z ${budget.daysInMonth} dni miesiąca</small>`, 'pieniadze', 'today-open')],
      rozliczenie: ['rozliczenie', go(`<span class="figure figure-sm">${balanceEuro(settleUp.balance.eur)}</span><span class="preview">${settleUp.balance.label} <span class="amount">≈ ${pln(settleUp.balance.pln)}</span></span>`, 'rozliczenie', 'today-open')],
      zakupy: ['zakupy', go(`<span class="figure figure-sm">${products.length}</span><span class="figure-label">Na liście</span><span class="preview">${products.slice(0,3).map(item => esc(item.name)).join(' · ')}</span>`, 'zakupy', 'today-open')],
      nastepny: ['padron', [nextSteps.pet,nextSteps.papers].map((step,index) => go(
        `${tileIcon(index ? 'dokumenty' : 'zwierzeta','clay')}<span><strong>${esc(step.title)}</strong><small>${esc(step.dueLabel)} · ${person(step.for)}</small></span>${icon('next')}`,
        step.openId ?? 'zwierzeta', 'next-step')).join('')]
    };
    return `<header class="hero">${tiles()}${plaque(label('dzis'), data.todayLabel)}</header>
      <div class="today-grid">${state.order.map((id,index) => {
        const [screen,body] = contents[id];
        return `<article class="today-card" data-card="${id}"><header class="today-header"><span class="tile-no" aria-hidden="true">${String(index + 1).padStart(2,'0')}</span><h2>${go(`${data.todayBlocks.labels[id]}${icon('next')}`, screen, 'card-title')}</h2>
          <div class="reorder">${button(icon('up'), 'move-up', id, 'icon-button', `aria-label="Przesuń w górę: ${data.todayBlocks.labels[id]}" ${index === 0 ? 'disabled' : ''}`)}
            ${button(icon('down'), 'move-down', id, 'icon-button', `aria-label="Przesuń w dół: ${data.todayBlocks.labels[id]}" ${index === state.order.length - 1 ? 'disabled' : ''}`)}</div></header>${body}</article>`;
      }).join('')}</div>`;
  }

  function budgetScreen() {
    const categoryRow = (item,index) => {
      const {name,planned,spent,note,subs} = item;
      const hasSubs = Boolean(subs?.length);
      const isOpen = state.expanded.has(index);
      const title = hasSubs ? button(`${icon(isOpen ? 'up' : 'down')}<span>${esc(name)}</span>`, 'category', index, 'category-toggle', `aria-expanded="${isOpen}"`) : esc(name);
      const pending = !isOpen && subs?.find(sub => sub.note);
      const bill = note ?? (pending && `${pending.name} · ${pending.note}`);
      return `<tr class="${subs ? '' : 'sub'}"><th scope="row">${title}${meter(spent,planned,`Wydano: ${name}`)}${bill ? `<small class="warning">${esc(bill)}</small>` : ''}</th>
        <td class="num">${euro(planned)}</td><td class="num">${euro(spent)}</td><td class="num ${spent > planned ? 'negative' : ''}">${euro(planned - spent)}</td></tr>`;
    };
    return `${heading('Budżet miesiąca', budget.month, add('Dodaj wydatek'))}${financeSwitch()}
      <div class="split budget-split">
      <section class="panel summary"><h2>Zostało w budżecie</h2><p class="figure figure-hero">${euro(budget.left)}</p>
        <p class="per-day"><span>Można jeszcze wydać dziennie</span><strong class="amount">${euro(budget.perDayLeft)}</strong></p>
        ${dayTiles()}<small class="meter-note">Dzień ${budget.dayOfMonth} z ${budget.daysInMonth} · zostało ${budget.daysLeftIncludingToday} dni z dzisiejszym</small>
        <dl class="summary-list"><div><dt>Zaplanowano</dt><dd>${euro(budget.planned)}</dd></div><div><dt>Wydano</dt><dd>${euro(budget.spent)}</dd></div></dl></section>
      <div class="stack budget-details"><section class="panel"><h2>Kategorie</h2><table class="budget-table"><thead><tr><th scope="col">Kategoria</th><th scope="col">Plan</th><th scope="col">Wydano</th><th scope="col">Zostało</th></tr></thead>
        <tbody>${budget.categories.map((item,index) => categoryRow(item,index) + (state.expanded.has(index) ? item.subs.map(item => categoryRow(item,-1)).join('') : '')).join('')}</tbody></table></section>
        <section class="panel"><h2>Ostatnie wydatki</h2><ul class="list">${state.expenses.map(item =>
          `<li class="line-item"><div><strong>${esc(item.note || item.category)}</strong><small>${shortDate(item.date)} · ${esc(item.category)} · ${payer(item.paidBy)}</small></div><span class="amount">${euro(item.amount)}</span></li>`).join('')}</ul></section></div></div>`;
  }

  function settleScreen() {
    const {balance,split,splitLabel,entries,explain} = settleUp;
    return `${heading('Rozliczenie')}${financeSwitch()}<div class="split settle-split">
      <section class="panel balance-card"><h2>${balance.label}</h2><p class="figure figure-hero">${balanceEuro(balance.eur)}</p><p class="figure-label pln">≈ ${pln(balance.pln)}</p>
        <div class="split-meter" style="--fill:${split.patryk}%" aria-hidden="true"><span></span><span></span></div>
        <p class="split-legend"><span><i class="swatch p"></i>${person('patryk')} ${split.patryk} %</span><span><i class="swatch m"></i>${person('marlena')} ${split.marlena} %</span></p>
        <p class="meta">${esc(splitLabel)}</p><p class="meta">${esc(data.rate.source)} · ${euro(1)} ≈ ${pln(data.rate.eurPln)}</p>
        <button class="button" disabled>Zapisz zwrot</button></section>
      <section class="panel"><h2>Wydatki i zwroty</h2><ul class="list">${entries.map(entry => {
        const effect = entry.effect.owes ? `${person(entry.effect.owes)} oddaje` : `${person(entry.effect.paysBack)} zwrócił`;
        const kind = addExpense.personalKinds.find(item => item.id === entry.kind)?.label ?? 'Zwrot';
        return `<li class="line-item"><div><strong>${esc(entry.text)}</strong><small>${shortDate(entry.date)} · ${kind} · ${payer(entry.paidBy)} · ${entry.currency === 'PLN' ? `${pln(entry.amount)} ≈ ${euro(entry.eurEquivalent)}` : euro(entry.amount)}</small></div><div class="effect"><b class="amount">${balanceEuro(entry.effect.eur)}</b><small>${effect}</small></div></li>`;
      }).join('')}</ul><p class="group-note meta">${esc(explain)}</p></section></div>`;
  }

  function shoppingScreen() {
    const matches = item => !state.shop || item.shop === state.shop;
    const filters = () => `<div class="filters" aria-label="Filtr według sklepu">${['',...shopping.shops].map(shop =>
      button(shop || 'Wszystkie', 'shop', shop, 'chip', `aria-pressed="${state.shop === shop}"`)).join('')}</div>`;
    const bought = state.products.filter(item => item.isBought);
    const rows = items => items.filter(matches).map(item => {
      const index = state.products.indexOf(item);
      return `<label class="check-row"><input type="checkbox" data-change="product" data-index="${index}" ${item.isBought ? 'checked' : ''}><span>${esc(item.name)}${item.shop ? `<small>${tag(item.shop)}</small>` : ''}</span><span class="amount">${esc(item.amount)}</span></label>`;
    }).join('') || '<p class="empty">Brak produktów.</p>';
    return `${heading('Lista zakupów', `${openProducts().length} do kupienia · ${bought.length} kupione dziś`)}<div class="split shopping-split">
      <section class="panel shopping-list"><div class="mobile-only">${filters()}</div>
        <h2>Do kupienia</h2>${rows(openProducts())}<h2>Kupione dziś</h2>${rows(bought)}
        <div class="mobile-only">${usualItems()}</div>
        ${button('Zapisz te zakupy jako wydatek','shopping-expense','','button primary wide',bought.length ? '' : 'disabled')}</section>
      <div class="stack"><section class="panel desktop-only"><h2>Sklepy</h2>${filters()}${usualItems()}</section>
        <section class="panel"><h2>Rzeczy do kupienia</h2><ul class="list">${shopping.thingsToBuy.map(item => `<li class="line-item"><div><strong>${esc(item.name)}</strong>${tag(`Priorytet: ${item.priority}`,'priority')}${item.note ? `<small>${esc(item.note)}</small>` : ''}
          ${item.link ? `<a class="inline-link" href="${esc(item.link)}" target="_blank" rel="noopener">Zobacz ofertę ${icon('external')}</a>` : ''}</div><span class="amount">${euro(item.price)}</span></li>`).join('')}</ul>
          <p class="thing-total"><strong>Razem w planie</strong><strong class="amount">${euro(shopping.thingsToBuyTotal)}</strong></p></section></div></div>`;
  }

  function usualItems() {
    return `<div class="usual-section"><h2>Zwykłe produkty</h2><div class="usual">${shopping.usualItems.map(item => {
      const isListed = openProducts().some(product => product.name === item);
      return button(`${icon(isListed ? 'check' : 'plus')}${esc(item)}`, 'usual', item, 'chip', isListed ? 'disabled' : '');
    }).join('')}</div></div>`;
  }

  function calendarScreen() {
    const all = eventList().filter(entry => entry.date >= data.today);
    const dates = [...new Set(all.map(entry => entry.date))];
    const month = data.today.slice(0,7);
    const monthDays = budget.daysInMonth;
    const offset = calendar.firstWeekday - 1;
    const cellCount = Math.ceil((offset + monthDays) / 7) * 7;
    const firstMonday = offset ? 8 - offset : 1;
    const weekdays = Array.from({length:7}, (_, day) => formatDate(`${month}-${String(day + firstMonday).padStart(2,'0')}`, {weekday:'short'}));
    const linked = entry => target(entry) !== 'kalendarz';
    const agenda = days => days.map(date => `<div class="agenda-day"><time datetime="${date}">${shortDate(date)}<small>${formatDate(date,{weekday:'short'})}</small></time><div>${all.filter(entry => entry.date === date).map(entry => {
      const content = `<span class="kind-dot ${entry.kind}">${icon(entry.kind)}</span><span><strong>${entry.time ? `${entry.time} · ` : ''}${esc(entry.title)}</strong><small class="meta">${calendar.kinds[entry.kind]} · ${who(entry.for)}</small></span>`;
      return linked(entry) ? go(`${content}${icon('next')}`,target(entry),'day-link') : `<div class="event-line">${content}</div>`;
    }).join('')}</div></div>`).join('');
    const monthGrid = Array.from({length:cellCount}, (_,index) => {
      const day = index - offset + 1;
      if (day < 1 || day > monthDays) return '<div class="day-cell is-blank" aria-hidden="true"></div>';
      const date = `${month}-${String(day).padStart(2,'0')}`;
      return `<div class="day-cell ${date === data.today ? 'is-today' : ''} ${date < data.today ? 'is-past' : ''}"><time class="day-number" datetime="${date}" ${date === data.today ? 'aria-current="date"' : ''}>${day}</time>
        ${all.filter(entry => entry.date === date).map(entry => {
          const content = `${entry.time ? `${entry.time} · ` : ''}${esc(entry.title)}<small>${who(entry.for)} · ${calendar.kinds[entry.kind]}</small>`;
          return linked(entry) ? go(content, target(entry), `calendar-event ${entry.kind}`) : `<span class="calendar-event ${entry.kind}">${content}</span>`;
        }).join('')}</div>`;
    }).join('');
    return `${heading('Kalendarz', calendar.month)}${plannerSwitch()}
      <section class="panel narrow-agenda" aria-label="Wydarzenia od dziś">${agenda(dates)}</section>
      <div class="wide-agenda stack"><section class="month-grid" aria-label="${calendar.month}">${weekdays.map(day =>
        `<div class="weekday">${day}</div>`).join('')}${monthGrid}</section><section class="panel later"><h2>Nadchodzące terminy</h2>${agenda(dates.filter(date => !date.startsWith(month)))}</section></div>`;
  }

  function todoScreen() {
    const task = state.todos.find(item => item.id === state.task);
    const done = state.todos.filter(item => item.done);
    const tasks = items => items.map(item => {
      const text = `<strong>${esc(item.title)}</strong><small>${who(item.for)}${item.date ? ` · ${shortDate(item.date)}` : ''}${item.repeat ? ` · ${esc(item.repeat)}` : ''}${item.checklist ? ` · lista ${item.checklist.filter(step => step.done).length}/${item.checklist.length}` : ''}</small>`;
      return `<div class="task-row"><label class="task-check"><input type="checkbox" data-change="task-done" data-index="${esc(item.id)}" aria-label="${esc(item.title)}" ${item.done ? 'checked' : ''}></label>
        ${item.checklist ? button(`${text}${icon(state.isTaskOpen && item.id === state.task ? 'up' : 'next')}`,'task-open', item.id,'plain-button has-list',`aria-pressed="${state.isTaskOpen && item.id === state.task}"`) : `<div class="task-copy">${text}</div>`}</div>
        ${item.checklist && item.id === state.task && state.isTaskOpen ? `<div class="mobile-task">${checklist(item.checklist,'task-check')}</div>` : ''}`;
    }).join('');
    return `${heading('Zadania', `${activeTasks().length} do zrobienia`)}${plannerSwitch()}<div class="split"><section class="panel task-list"><h2>Do zrobienia</h2>${tasks(activeTasks())}
      <details ${state.isDoneOpen ? 'open' : ''}><summary>Ukończone (${done.length})</summary>${tasks(done) || '<p class="empty">Brak ukończonych zadań.</p>'}</details></section>
      <section class="panel desktop-task"><p class="eyebrow">Lista kroków</p><h2>${esc(task.title)}</h2><p class="meta">${who(task.for)} · ${shortDate(task.date)} · ${esc(task.repeat)}</p>${checklist(task.checklist,'task-check')}</section></div>`;
  }

  function checklist(items, action) {
    return items.map((item,index) => `<label class="check-row"><input type="checkbox" data-change="${action}" data-index="${index}" ${item.done ? 'checked' : ''}><span>${esc(item.text)}</span></label>`).join('');
  }

  function padronScreen() {
    const item = papers.appointment;
    const completed = state.documents.filter(doc => doc.done).length;
    return `${go(`${icon('back')} ${label(state.padronBack)}`,state.padronBack,'inline-link back')}${heading('Wizyta: padrón',item.title)}
      <div class="split papers-split"><section class="panel appointment"><p class="date-plate"><span>${formatDate(item.date,{weekday:'long'})}</span><b>${formatDate(item.date,{day:'numeric'})}</b><span>${formatDate(item.date,{month:'long'})} · ${item.time}</span></p>
        <dl class="info-list">
        <div><dt>Dla kogo</dt><dd>${person(item.for)}</dd></div><div><dt>Termin</dt><dd>${esc(item.dateLabel)}</dd></div>
        <div><dt>Miejsce</dt><dd>${esc(item.place)}</dd><dd><a class="inline-link" href="${esc(item.mapsUrl)}" target="_blank" rel="noopener">${icon('pin')}${esc(item.address)}${icon('external')}</a></dd></div></dl>
        <a href="${esc(item.link)}" target="_blank" rel="noopener" class="inline-link">${esc(item.linkLabel)}${icon('external')}</a>
        <p class="meta">${esc(item.reminder)}</p></section>
        <section class="panel"><h2>Co zabrać</h2><p class="meta" id="document-count" role="status">${completed} z ${state.documents.length} gotowe</p>${checklist(state.documents,'document')}
          <p class="tip">${esc(item.tip)}</p><button class="button ghost-print" disabled>${icon('dokumenty')}${esc(item.printLabel)}</button></section></div>`;
  }

  function papersScreen() {
    return `${heading(label('dokumenty'))}<div class="switch">${Object.keys(papers.people).map(id =>
      button(person(id),'person',id,'',state.person === id ? 'aria-current="true"' : '')).join('')}</div>
      <section class="panel" aria-label="Dokumenty: ${person(state.person)}"><ul class="list">${papers.people[state.person].map(item => {
        const copy = `<span class="doc-title">${tileIcon('dokumenty', item.status === 'gotowe' ? 'good' : '')}<strong>${esc(item.title)}</strong></span>${tag(item.status,item.status === 'gotowe' ? 'done' : item.status === 'umówione' ? 'dokumenty' : '')}`;
        return `<li class="line-item">${item.openId ? go(`${copy}${icon('next')}`, item.openId,'link-row') : `<div class="link-row static">${copy}</div>`}</li>`;
      }).join('')}</ul></section>`;
  }

  function mural() {
    return `<svg class="mural" viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect class="m-sky" width="360" height="150"/>
      <circle class="m-sun" cx="250" cy="74" r="30"/>
      <path class="m-ray" d="M250 26v-12M250 134v0M205 74h-12M307 74h12M218 42l-8-8M282 42l8-8M218 106l-8 8M282 106l8 8"/>
      <path class="m-sea" d="M0 96h360v54H0z"/>
      <path class="m-wave" d="M10 108c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6M150 116c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6 12-6 24-6 12 6 24 6M60 132c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6M230 136c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6"/>
      <path class="m-roof" d="M40 96V74l26-30 26 30v22Z"/>
      <path class="m-line" d="M40 74l26-30 26 30M47 66h38M53 58h26M66 44v-6M58 96V82a8 8 0 0 1 16 0v14"/>
      <path class="m-hull" d="M180 98h54l-8 10h-38Z"/>
      <path class="m-line" d="M206 98V40M206 42l24 52h-24M202 50l-18 44h18"/>
      <path class="m-sail" d="M206 42l24 52h-24Z"/>
      <path class="m-grout" d="M60 0v150M120 0v150M180 0v150M240 0v150M300 0v150M0 50h360M0 100h360"/>
    </svg>`;
  }

  function ideaCard(idea) {
    const planned = idea.plannedFor ? `<p class="planned">${icon('kalendarz')}Zaplanowane: <b>${dayDate(idea.plannedFor)}</b></p>` : '';
    const host = idea.link ? new URL(idea.link).hostname.replace(/^www\./,'') : '';
    return `<article class="idea-card ${idea.plannedFor ? 'is-planned' : ''}">
      <header class="idea-head">${tileIcon(idea.type)}<span class="eyebrow">${esc(coRobimy.ideaTypes[idea.type])}</span></header>
      <h3>${esc(idea.title)}</h3>${planned}
      <ul class="idea-facts">
        <li>${icon('clock')}<span>${esc(idea.when)}</span></li>
        <li><a class="inline-link" href="${esc(idea.mapsUrl)}" target="_blank" rel="noopener">${icon('pin')}<span>${esc(idea.place)}</span>${icon('external')}</a></li>
        ${host ? `<li><a class="inline-link" href="${esc(idea.link)}" target="_blank" rel="noopener">${icon('external')}<span>${esc(host)}</span></a></li>` : ''}
      </ul>
      ${idea.note ? `<p class="idea-note">${esc(idea.note)}</p>` : ''}
      <p class="by">${icon('person')}Od: ${who(idea.addedBy)}</p>
      <div class="idea-actions">${button(`${icon('kalendarz')}${idea.plannedFor ? 'Zmień termin' : 'Zaplanuj'}`,'plan',idea.id,'button')}${button(`${icon('check')}Byliśmy`,'been',idea.id,'button primary')}</div>
    </article>`;
  }

  function beenList(items) {
    return items.length ? `<ul class="list been-list">${items.map(idea => `<li class="line-item"><div>${tileIcon(idea.type,'small')}<span><strong>${esc(idea.title)}</strong><small>Byliśmy ${dayDate(idea.doneOn)} · ${esc(coRobimy.ideaTypes[idea.type])}</small></span></div>${stamp('Byliśmy', idea.doneOn)}</li>`).join('')}</ul>`
      : '<p class="empty">Jeszcze nic. Pierwsze wyjście trafi tutaj.</p>';
  }

  function corobimyScreen() {
    const viewSwitch = switcher(nav.corobimyViews.map(view => [view.id, view.label]), 'co-view', state.coView);
    const header = `<header class="co-hero">${mural()}<div class="plaque"><h1>${esc(coRobimy.title)}</h1><p>${({pomysly:'Pomysły na wolny czas w Walencji', restauracje:'Restauracje, które chcemy poznać', filmy:'Filmy, które chcemy obejrzeć'})[state.coView]}</p></div></header>${viewSwitch}`;
    if (state.coView === 'filmy') return header + filmsView();
    if (state.coView === 'restauracje') return header + restaurantsView();
    const open = state.ideas.filter(idea => !idea.done && (!state.ideaType || idea.type === state.ideaType))
      .sort((a,b) => (a.plannedFor ?? '9').localeCompare(b.plannedFor ?? '9'));
    const been = state.ideas.filter(idea => idea.done).sort((a,b) => b.doneOn.localeCompare(a.doneOn));
    const chips = `<div class="filters" aria-label="Filtr według rodzaju">${['',...Object.keys(coRobimy.ideaTypes)].map(type =>
      button(`${type ? icon(type) : ''}${type ? coRobimy.ideaTypes[type] : 'Wszystkie'}`,'idea-type',type,'chip',`aria-pressed="${state.ideaType === type}"`)).join('')}</div>`;
    const cards = open.length ? `<div class="idea-grid">${open.map(ideaCard).join('')}</div>`
      : `<div class="empty-state">${tiles('small')}<p><strong>Brak pomysłów tego rodzaju.</strong><br>Dodaj pierwszy przyciskiem „+”.</p></div>`;
    return `${header}<div class="split co-split"><div class="co-main"><div class="mobile-only">${chips}</div>${cards}
        <details class="mobile-only folded" ${state.isBeenOpen ? 'open' : ''} data-fold="isBeenOpen"><summary>Byliśmy (${been.length})</summary>${beenList(been)}</details></div>
      <aside class="stack desktop-only"><section class="panel"><h2>Rodzaj</h2>${chips}</section><section class="panel"><h2>Byliśmy</h2>${beenList(been)}</section></aside></div>`;
  }

  function restaurantsView() {
    const open = state.restaurants.filter(place => !place.visited);
    const visited = state.restaurants.filter(place => place.visited).sort((a,b) => b.visitedOn.localeCompare(a.visitedOn));
    const visitedList = visited.length ? `<ul class="list been-list">${visited.map(place => `<li class="line-item"><div>${tileIcon('restauracja','small')}<span><strong>${esc(place.name)}</strong><small>Byliśmy ${dayDate(place.visitedOn)} · ${esc(place.area)}</small></span></div>${stamp('Byliśmy', place.visitedOn)}</li>`).join('')}</ul>`
      : '<p class="empty">Jeszcze nigdzie nie byliście z tej listy.</p>';
    const rows = open.length ? `<ul class="film-list">${open.map(place => `<li class="film-row">${tileIcon('restauracja')}
        <div class="film-copy"><h3>${esc(place.name)} <span class="price" aria-label="Poziom cen: ${place.price.length} z 3">${esc(place.price)}</span></h3><p class="meta">${esc(place.cuisine)}</p>
          <a class="inline-link" href="${esc(place.mapsUrl)}" target="_blank" rel="noopener">${icon('pin')}<span>${esc(place.area)}</span>${icon('external')}</a>
          ${place.note ? `<p class="idea-note">${esc(place.note)}</p>` : ''}<p class="by">${icon('person')}Kto chce: ${who(place.wants)}</p></div>
        ${button(`${icon('check')}Byliśmy`,'visited',place.id,'button')}</li>`).join('')}</ul>`
      : `<div class="empty-state">${tiles('small')}<p><strong>Lista restauracji jest pusta.</strong><br>Dodaj miejsce przyciskiem „+”.</p></div>`;
    return `<div class="split co-split"><div class="co-main"><section class="panel films"><h2>Do spróbowania (${open.length})</h2>${rows}</section>
        <details class="mobile-only folded" ${state.isVisitedOpen ? 'open' : ''} data-fold="isVisitedOpen"><summary>Byliśmy (${visited.length})</summary>${visitedList}</details></div>
      <aside class="stack desktop-only"><section class="panel"><h2>Byliśmy</h2>${visitedList}</section></aside></div>`;
  }

  function filmsView() {
    const open = state.films.filter(film => !film.watched);
    const watched = state.films.filter(film => film.watched).sort((a,b) => b.watchedOn.localeCompare(a.watchedOn));
    const watchedList = watched.length ? `<ul class="list been-list">${watched.map(film => `<li class="line-item"><div>${tileIcon('film','small')}<span><strong>${esc(film.title)}</strong><small>Obejrzane ${dayDate(film.watchedOn)} · ${esc(film.where)}</small></span></div>${stamp('Obejrzane', film.watchedOn)}</li>`).join('')}</ul>`
      : '<p class="empty">Jeszcze nic nie obejrzeliście z tej listy.</p>';
    const rows = open.length ? `<ul class="film-list">${open.map(film => `<li class="film-row">${tileIcon(film.where.startsWith('Kino') ? 'film' : 'tv')}
        <div class="film-copy"><h3>${esc(film.title)}</h3><p class="meta">${esc(film.where)}${film.note ? ` · ${esc(film.note)}` : ''}</p><p class="by">${icon('person')}Kto chce: ${who(film.wants)}</p></div>
        ${button(`${icon('check')}Obejrzane`,'watched',film.id,'button')}</li>`).join('')}</ul>`
      : `<div class="empty-state">${tiles('small')}<p><strong>Lista filmów jest pusta.</strong><br>Dodaj film przyciskiem „+”.</p></div>`;
    return `<div class="split co-split"><div class="co-main"><section class="panel films"><h2>Do obejrzenia (${open.length})</h2>${rows}</section>
        <details class="mobile-only folded" ${state.isWatchedOpen ? 'open' : ''} data-fold="isWatchedOpen"><summary>Obejrzane (${watched.length})</summary>${watchedList}</details></div>
      <aside class="stack desktop-only"><section class="panel"><h2>Obejrzane</h2>${watchedList}</section></aside></div>`;
  }

  const screens = {
    dzis: todayScreen, pieniadze: budgetScreen, rozliczenie: settleScreen,
    zakupy: shoppingScreen, kalendarz: calendarScreen, zadania: todoScreen,
    padron: padronScreen, dokumenty: papersScreen, corobimy: corobimyScreen,
    zwierzeta: () => `${heading(label('zwierzeta'))}<section class="panel pet"><div class="empty-state">${tiles('small')}<p>${tileIcon('zwierzeta','clay')}</p></div><h2>${esc(nextSteps.pet.title)}</h2><p>${esc(nextSteps.pet.dueLabel)} · ${person(nextSteps.pet.for)}</p><p class="meta">${esc(nextSteps.pet.where)}</p></section>`,
    ustawienia: () => `${heading(label('ustawienia'))}<section class="panel"><h2>Domownicy</h2><ul class="list">${['patryk','marlena'].map(id =>
      `<li class="line-item"><span class="doc-title"><span class="initial">${data.people[id].initial}</span><strong>${person(id)}</strong></span></li>`).join('')}</ul></section>`
  };

  function currentSection() {
    return ({rozliczenie:'pieniadze', zadania:'kalendarz', padron:'dokumenty'})[state.screen] ?? state.screen;
  }

  function renderNav() {
    const current = currentSection();
    const navItems = ids => ids.map(id => button(`${icon(id)}<span>${label(id)}</span>`,'go',id,'nav-item', id === current ? 'aria-current="page"' : '')).join('');
    document.querySelector('#desktop-nav').innerHTML = `${navItems(nav.tabs)}<p class="nav-label">Dom i papiery</p>${navItems(nav.topMenu.map(item => item.id))}`;
    document.querySelector('#phone-nav').innerHTML = navItems(nav.tabs);
    document.querySelector('.top-menu').toggleAttribute('data-active', nav.topMenu.some(item => item.id === current));
  }

  function renderScreen() {
    main.innerHTML = screens[state.screen]();
    main.dataset.screen = state.screen;
  }

  function navigate(screen) {
    if (dialog.open) dialog.close();
    if (screen === 'padron') state.padronBack = state.screen === 'padron' ? state.padronBack : state.screen;
    state.screen = screen;
    renderNav();
    renderScreen();
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }

  function overlay(title, kind, content) {
    if (dialog.open) dialog.close();
    dialog.className = kind;
    dialog.innerHTML = `<div class="overlay-inner"><header class="overlay-header"><h2 id="overlay-title">${title}</h2>
      ${button(icon('close'),'close','','icon-button','aria-label="Zamknij"')}</header>${content}</div>`;
    dialog.showModal();
  }

  const choices = (items, name, active) => items.map(item => `<label class="choice"><input type="radio" name="${name}" value="${item.id}" ${item.id === active ? 'checked' : ''}>
    <span>${item.label}${item.hint ? `<small>${item.hint}</small>` : ''}</span></label>`).join('');

  function showAdd(id, isShopping = false) {
    if (id === 'pomysl') {
      overlay(nav.addMenu.find(item => item.id === 'pomysl').label,'simple-sheet',`<form class="expense-form" data-form="pomysl">
        <fieldset><legend>Co dodajesz</legend><div class="row-wrap">${choices([{id:'pomysl',label:'Pomysł'},{id:'restauracja',label:'Restauracja'},{id:'film',label:'Film'}],'what',({filmy:'film',restauracje:'restauracja'})[state.coView] ?? 'pomysl')}</div></fieldset>
        <label class="field">Nazwa lub tytuł<input name="title" maxlength="130" required autofocus></label>
        <label class="field" data-for="pomysl">Rodzaj<select name="type">${Object.entries(coRobimy.ideaTypes).map(([key,value]) => `<option value="${key}">${value}</option>`).join('')}</select></label>
        <label class="field" data-for="restauracja">Dzielnica<input name="area" maxlength="60" placeholder="np. Ruzafa"></label>
        <label class="field" data-for="film">Gdzie<input name="where" maxlength="80" placeholder="np. Kino · Cines Lys albo VOD · Filmin"></label>
        <button class="button primary" type="submit">Dodaj</button></form>`);
      toggleWhat();
      return;
    }
    if (id !== 'wydatek') {
      const title = id === 'produkt' ? 'Dodaj do listy zakupów' : 'Dodaj zadanie';
      overlay(title, 'simple-sheet', `<form class="expense-form" data-form="${id}"><label class="field">${id === 'produkt' ? 'Produkt' : 'Zadanie'}<input name="title" maxlength="130" required autofocus></label><button class="button primary" type="submit">Zapisz</button></form>`);
      return;
    }
    const example = addExpense.example;
    overlay('Dodaj wydatek','expense',`<form class="expense-form" data-form="wydatek">
      <label class="field amount-field">Kwota<div class="amount-input"><input name="amount" inputmode="decimal" placeholder="0,00" autocomplete="off" required autofocus><span aria-hidden="true">€</span></div></label>
      <fieldset><legend>Kategoria</legend><div class="category-pickers">
      <label class="field">Główna<select name="category" data-change="expense-category">${budget.categories.map(item => `<option>${esc(item.name)}</option>`).join('')}</select></label>
      <label class="field">Podkategoria<select name="subcategory" data-change="expense-subcategory"></select></label></div></fieldset>
      <div class="row-wrap" aria-label="Szybki wybór kategorii">${addExpense.quickCategories.map(category =>
        button(esc(category.split(' › ').at(-1)),'quick-category',category,'chip')).join('')}</div>
      <div class="form-pair"><label class="field">Data<input type="date" name="date" value="${example.date}" required></label>
      <label class="field">Notatka<textarea name="note" rows="1" maxlength="180">${esc(isShopping ? 'Zakupy' : example.note)}</textarea></label></div>
      <fieldset><legend>Kto płacił</legend><div class="row-wrap">${choices(addExpense.payers,'payer',example.paidBy)}</div></fieldset>
      <fieldset id="kinds" hidden><legend>Rodzaj wydatku</legend>${choices(addExpense.personalKinds,'kind',addExpense.personalKinds[0].id)}</fieldset>
      <button class="button primary" type="submit">Zapisz wydatek</button></form>`);
    applyCategory(example.category);
  }

  function toggleWhat() {
    const what = dialog.querySelector('[name="what"]:checked').value;
    dialog.querySelectorAll('[data-for]').forEach(field => { field.hidden = field.dataset.for !== what; });
  }

  function showPlan(id) {
    const idea = state.ideas.find(item => item.id === id);
    const saturday = addDays(data.today, (6 - dateValue(data.today).getDay() + 7) % 7 || 7);
    const quick = [saturday, addDays(saturday,1), addDays(saturday,7)];
    overlay(`Zaplanuj: ${esc(idea.title)}`,'simple-sheet',`<form class="expense-form" data-form="plan" data-id="${id}">
      <div class="row-wrap" aria-label="Szybki wybór dnia">${quick.map(date => button(dayDate(date),'pick-date',date,'chip')).join('')}</div>
      <label class="field">Dzień<input type="date" name="date" min="${data.today}" value="${idea.plannedFor ?? saturday}" required></label>
      <button class="button primary" type="submit">Zaplanuj</button></form>`);
    markPickedDate();
  }

  function markPickedDate() {
    const value = dialog.querySelector('[name="date"]').value;
    dialog.querySelectorAll('[data-action="pick-date"]').forEach(chip => chip.setAttribute('aria-pressed', chip.dataset.value === value));
  }

  function applyCategory(path) {
    const [category,subcategory] = path.split(' › ');
    const form = dialog.querySelector('form');
    const mainCategory = budget.categories.find(item => item.name === category);
    form.elements.category.value = category;
    form.elements.subcategory.innerHTML = mainCategory.subs.length
      ? mainCategory.subs.map(item => `<option>${esc(item.name)}</option>`).join('')
      : '<option value="">Brak podkategorii</option>';
    form.elements.subcategory.disabled = !mainCategory.subs.length;
    if (subcategory) form.elements.subcategory.value = subcategory;
    updateQuickChips();
  }

  function updateQuickChips() {
    const {category,subcategory} = dialog.querySelector('form').elements;
    dialog.querySelectorAll('[data-action="quick-category"]').forEach(chip =>
      chip.setAttribute('aria-pressed',chip.dataset.value === `${category.value} › ${subcategory.value}`));
  }

  let toastTimer;
  function notify(message) {
    const toast = document.querySelector('#toast');
    clearTimeout(toastTimer);
    toast.textContent = message;
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2800);
  }

  function refreshControl(control) {
    const {action,value,change,index} = control.dataset;
    const isFocused = document.activeElement === control;
    renderScreen();
    if (!isFocused) return;
    const controls = [...main.querySelectorAll(action ? '[data-action]' : '[data-change]')];
    const sameControl = controls.find(item => action
      ? item.dataset.action === action && item.dataset.value === value && item.offsetWidth
      : item.dataset.change === change && item.dataset.index === index && item.offsetWidth);
    const replacement = sameControl?.disabled ? sameControl.parentElement.querySelector('button:not(:disabled)') : sameControl;
    if (!replacement && change === 'task-done') main.querySelector('summary')?.focus({preventScroll:true});
    if (!replacement && action) main.querySelector('.switch [aria-current]')?.focus({preventScroll:true});
    replacement?.focus({preventScroll:true});
  }

  function moveBlock(id, direction, control) {
    const position = state.order.indexOf(id);
    const target = position + direction;
    [state.order[position],state.order[target]] = [state.order[target],state.order[position]];
    refreshControl(control);
    parent.postMessage({type:'casita:order',order:state.order}, '*');
  }

  function appendProduct(name) {
    state.products.push({name, amount:'', shop:''});
    state.shop = '';
    notify('Dodano do listy zakupów.');
  }

  const actions = {
    go: navigate,
    menu: () => overlay('Dodaj','menu',nav.addMenu.map(item =>
      button(`${tileIcon(item.id)}${item.label}`,'add',item.id,'button menu-choice')).join('')),
    'top-menu': () => overlay('Więcej','top-sheet',nav.topMenu.map(item =>
      button(`${tileIcon(item.id)}<span>${item.label}</span>${icon('next')}`,'go',item.id,'button menu-choice', item.id === currentSection() ? 'aria-current="page"' : '')).join('')),
    add: id => showAdd(id),
    close: () => dialog.close(),
    'move-up': (id,control) => moveBlock(id,-1,control),
    'move-down': (id,control) => moveBlock(id,1,control),
    category: (id,control) => {
      const index = Number(id);
      if (state.expanded.has(index)) state.expanded.delete(index);
      else state.expanded.add(index);
      refreshControl(control);
    },
    shop: (shop,control) => { state.shop = shop; refreshControl(control); },
    usual: (name,control) => { appendProduct(name); refreshControl(control); },
    'shopping-expense': () => showAdd('wydatek',true),
    'task-open': (id,control) => {
      state.task = id;
      state.isTaskOpen = !state.isTaskOpen;
      refreshControl(control);
    },
    person: (id,control) => { state.person = id; refreshControl(control); },
    'quick-category': applyCategory,
    'co-view': (view,control) => { state.coView = view; refreshControl(control); },
    'idea-type': (type,control) => { state.ideaType = type; refreshControl(control); },
    plan: showPlan,
    'pick-date': date => { dialog.querySelector('[name="date"]').value = date; markPickedDate(); },
    been: (id,control) => {
      const idea = state.ideas.find(item => item.id === id);
      Object.assign(idea, {done:true, doneOn:data.today});
      refreshControl(control);
      notify(`Byliśmy: ${idea.title}.`);
    },
    visited: (id,control) => {
      const place = state.restaurants.find(item => item.id === id);
      Object.assign(place, {visited:true, visitedOn:data.today});
      refreshControl(control);
      notify(`Byliśmy: ${place.name}.`);
    },
    watched: (id,control) => {
      const film = state.films.find(item => item.id === id);
      Object.assign(film, {watched:true, watchedOn:data.today});
      refreshControl(control);
      notify(`Obejrzane: ${film.title}.`);
    }
  };

  document.addEventListener('click', event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      return;
    }
    const control = event.target.closest('[data-action]');
    if (control && !control.disabled) actions[control.dataset.action](control.dataset.value,control);
  });

  main.addEventListener('toggle', event => {
    if (event.target.matches('.task-list details')) state.isDoneOpen = event.target.open;
    if (event.target.dataset.fold) state[event.target.dataset.fold] = event.target.open;
  }, true);

  const changes = {
    product: (input,index) => { state.products[index].isBought = input.checked; refreshControl(input); },
    'task-done': (input,id) => {
      state.todos.find(item => item.id === id).done = input.checked;
      refreshControl(input);
    },
    'task-check': (input,index) => { state.todos.find(item => item.id === state.task).checklist[index].done = input.checked; },
    document: (input,index) => {
      state.documents[index].done = input.checked;
      document.querySelector('#document-count').textContent = `${state.documents.filter(item => item.done).length} z ${state.documents.length} gotowe`;
    },
    'expense-category': input => applyCategory(input.value),
    'expense-subcategory': updateQuickChips
  };
  document.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'payer') dialog.querySelector('#kinds').hidden = input.value === 'wspolne';
    if (input.name === 'what') toggleWhat();
    if (input.name === 'date' && dialog.querySelector('[data-form="plan"]')) markPickedDate();
    if (input.dataset.change) changes[input.dataset.change](input,input.dataset.index);
  });

  function saveExpense(form, fields) {
    const value = fields.get('amount').trim().replace(/\s/g,'').replace(',','.');
    const amount = Number(value);
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(amount) || amount <= 0) {
      form.elements.amount.setCustomValidity('Wpisz kwotę większą od zera, z maksymalnie dwiema cyframi po przecinku.');
      form.elements.amount.reportValidity();
      return;
    }
    const paidBy = fields.get('payer');
    state.expenses.unshift({
      date:fields.get('date'), amount, category:[fields.get('category'),fields.get('subcategory')].filter(Boolean).join(' › '),
      note:fields.get('note').trim(), paidBy, kind:paidBy === 'wspolne' ? undefined : fields.get('kind')
    });
    dialog.close();
    if (state.screen === 'pieniadze') renderScreen();
    notify('Zapisano wydatek.');
  }

  dialog.addEventListener('input', event => {
    if (event.target.name === 'amount' || event.target.name === 'title') event.target.setCustomValidity('');
  });

  dialog.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const fields = new FormData(form);
    const kind = form.dataset.form;
    if (kind === 'wydatek') {
      saveExpense(form,fields);
      return;
    }
    if (kind === 'plan') {
      const idea = state.ideas.find(item => item.id === form.dataset.id);
      idea.plannedFor = fields.get('date');
      dialog.close();
      renderScreen();
      notify(`Zaplanowano na ${dayDate(idea.plannedFor)}.`);
      return;
    }
    const title = fields.get('title').trim();
    if (!title) {
      form.elements.title.setCustomValidity('Wpisz nazwę.');
      form.elements.title.reportValidity();
      return;
    }
    dialog.close();
    if (kind === 'pomysl') {
      const what = fields.get('what');
      const isFilm = what === 'film';
      if (what === 'restauracja') {
        const area = fields.get('area').trim() || 'València';
        state.restaurants.unshift({id:`r-${state.restaurants.length}`, name:title, cuisine:'Do sprawdzenia', area, price:'€€',
          mapsUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${area} València`)}`, wants:'oboje', note:'', visited:false});
      } else if (isFilm) state.films.unshift({id:`f-${state.films.length}`, title, where:fields.get('where').trim() || 'Do ustalenia', wants:'oboje', note:'', watched:false});
      else state.ideas.unshift({id:`i-${state.ideas.length}`, title, type:fields.get('type'), when:'kiedykolwiek', place:'València',
        mapsUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} València`)}`, note:'', addedBy:'oboje', done:false});
      state.coView = ({film:'filmy', restauracja:'restauracje'})[what] ?? 'pomysly';
      state.ideaType = '';
      navigate('corobimy');
      notify(({film:'Dodano film.', restauracja:'Dodano restaurację.'})[what] ?? 'Dodano pomysł.');
    } else if (kind === 'produkt') {
      appendProduct(title);
      navigate('zakupy');
    } else {
      state.todos.push({id:`t-${state.todos.length}`, title, for:'oboje', date:'', done:false});
      navigate('zadania');
      notify('Dodano zadanie.');
    }
  });

  window.addEventListener('message', ({data: message}) => {
    if (message?.type !== 'casita:set') return;
    if (Array.isArray(message.order)) {
      const defaults = data.todayBlocks.defaultOrder;
      const valid = [...new Set(message.order.filter(id => defaults.includes(id)))];
      const nextOrder = [...valid,...defaults.filter(id => !valid.includes(id))];
      if (nextOrder.some((id,index) => id !== state.order[index])) {
        state.order = nextOrder;
        if (state.screen === 'dzis') renderScreen();
      }
    }
  });

  document.querySelector('.add-desktop').innerHTML = `${icon('plus')} Dodaj`;
  document.querySelector('.fab').innerHTML = icon('plus');
  document.querySelector('.top-menu').innerHTML = icon('menu');
  renderNav();
  renderScreen();
  parent.postMessage({type:'casita:ready'}, '*');
})();
