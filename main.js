'use strict';
/* Change the address here and it updates everywhere on the page. */
const EMAIL = 'jullianmusyoka@gmail.com';
const GITHUB = 'https://github.com/JulesInData';

/* Name, line, repository, image, how the image is framed */
const PROJECTS = [
  ['WHO Kenya pipeline', 'Mother and child health indicators, pulled from the WHO’s live API into PostgreSQL and Power BI.', 'WHO_mncah_project', 'who-kenya.jpg', 'Power BI dashboard of Kenya maternal, newborn and child health indicators'],
  ['Sales dashboard', 'A four page Power BI report on a star schema, with DAX measures.', 'Power_BI_Sales_Project', 'power-bi-sales.jpg', 'Power BI electronics sales dashboard'],
  ['Financial health', 'Seven classifiers on survey data from small businesses. XGBoost reached 86% accuracy.', 'financial_health_ML_project', 'financial-health.jpg', 'Correlation matrix from the financial health notebook'],
  ['Jumia in Excel', 'An interactive dashboard on price, discounts and customer ratings.', 'Jumia_Sales_Excel_Project', 'jumia-dashboard.jpg', 'Excel dashboard of Jumia sales'],
  ['BrawlOps AI', 'A game health monitor on synthetic data. Weekly alert precision went from 15% to 90%.', 'brawlops-ai', 'brawlops-eval.jpg', 'Bar chart comparing two question routers on a blind test'],
  ['Spacecraft anomalies', 'An LSTM that watches NASA telemetry for trouble. Full benchmark still to come.', 'spacecraft-anomaly-detection', 'spacecraft-telemetry.jpg', 'Telemetry chart with a labelled anomaly and the model’s error'],
  ['Tech layoffs', 'Around 2,300 layoff events, cleaned, ranked and totalled in SQL.', 'My-Projects', 'layoffs-sql.jpg', 'SQL for a rolling total of layoffs by month'],
  ['School and hospital', 'Two PostgreSQL schemas I designed, filled and queried from scratch.', 'postgreSQL_Project', 'school-hospital-sql.jpg', 'SQL that sorts exam results into performance bands'],
  ['SQL practice questions', 'Shop data and a set of challenges on CTEs, ranking and stored procedures.', 'SQL_PracticeQuestions', 'sql-questions.jpg', 'SQL for a stored procedure that returns a customer’s orders'],
  ['Bootcamp work', 'My LuxDev assignments in one place: SQL, Excel and Power BI.', 'Luxdev_DataAnalytics_Projects', 'bootcamp-sql.jpg', 'SQL using set operators across two schemas'],
  ['Iris classifier', 'Logistic regression in scikit-learn, with a first go at FastAPI.', 'IrisFlowerModel', 'iris.jpg', 'Scatter plot of iris petal length and width by species'],
  ['Child nutrition data', 'A mock dataset on growth and deficiency in children under five.', 'Malnutrition_under5s_data', 'malnutrition.jpg', 'Bar chart of four indicators in the mock nutrition data']
];
const WIDTHS = ['1.5fr 1fr 1.15fr', '1.1fr 1.45fr 1.1fr', '1fr 1.15fr 1.5fr'];

document.querySelectorAll('[data-mail]').forEach(a => { a.href = 'mailto:' + EMAIL; });
document.querySelectorAll('[data-mail-text]').forEach(a => { a.textContent = EMAIL; });

const board = document.getElementById('board');
for (let r = 0; r * 3 < PROJECTS.length; r++) {
  const row = document.createElement('div'); row.className = 'row'; row.style.setProperty('--cols', WIDTHS[r % 3]);
  row.innerHTML = PROJECTS.slice(r * 3, r * 3 + 3).map(([name, line, repo, img, alt]) => `
    <a class="key" href="${GITHUB}/${repo}" target="_blank" rel="noopener">
      <img src="images/${img}" alt="${alt}"${/sales|financial|brawlops|spacecraft|iris|malnutrition/.test(img) ? ' class="whole"' : ''} loading="lazy" draggable="false">
      <span class="name">${name}</span><span class="line">${line}</span>
    </a>`).join('');
  board.append(row);
}

/* ---------- jelly ---------- */
function startJelly() {
  if (!window.Jelly || !Jelly.ready()) throw new Error('no 3D');
  const hero = document.querySelector('.hero'), projects = document.querySelector('.projects');
  const widest = rows => Math.max(...rows.map(r => r.width));
  new Jelly.Word({
    text: 'portfolio', colours: Jelly.COLOURS, host: hero, slot: hero.querySelector('.slot'), pad: [900, 380], floor: 0,
    lines: () => {
      const tall = innerWidth < 760 && innerHeight > innerWidth * 1.15;
      return {rows: tall ? ['port', 'folio'] : ['portfolio'], pitch: 196,
        scale: (rows, w, h, page) => Math.min(page * .93 / widest(rows), h / (tall ? 415 : 222))};
    }
  });
  const c = Jelly.COLOURS, second = [2, 3, 4, 5, 6, 7, 0, 1].map(i => c[i]);
  new Jelly.Word({
    text: 'my projects', colours: second, host: projects, slot: projects.querySelector('.slot'), pad: [300, 380],
    lines: () => {
      const small = innerWidth < 760;
      return {rows: small ? ['my', 'projects'] : ['my projects'], align: 'left', setHeight: true, pitch: 200,
        scale: (rows, w) => w * (small ? 1 : .74) / widest(rows)};
    }
  });
  document.documentElement.classList.add('has3d');
  setTimeout(() => { if (!Jelly.wasTouched() && scrollY < innerHeight / 2) Jelly.words[0].tug('f', [62, 58]); }, 2600);
}
try { startJelly(); } catch (e) { document.querySelectorAll('.jelly-canvas').forEach(c => c.remove()); document.documentElement.classList.add('no3d'); }
