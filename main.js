/* ===== Student Results Management System ===== */

/* ---------- 1. Student class (private fields + validating getters/setters) ---------- */
class Student {
  #name; #grade1; #grade2; #grade3; #attendance;   // private fields: only code inside the class can touch them

  constructor(name, grade1, grade2, grade3, attendance) {
    // Using the setters guarantees validation runs on creation
    this.name = name;
    this.grade1 = grade1;
    this.grade2 = grade2;
    this.grade3 = grade3;
    this.attendance = attendance;
  }

  /** Converts raw input to a number in [0,100]; the empty check comes BEFORE Number(), because Number("") === 0. */
  static #parsePercent(value, label) {
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
      throw new Error(`${label} مطلوب ولا يمكن أن يكون فارغاً.`);
    }
    const number = Number(value);
    if (typeof value === 'boolean' || !Number.isFinite(number)) {
      throw new Error(`${label} يجب أن يكون رقماً صحيحاً.`);
    }
    if (number < 0 || number > 100) {
      throw new Error(`${label} يجب أن يكون بين 0 و 100.`);
    }
    return number;
  }

  get name() { return this.#name; }
  set name(value) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error('اسم الطالب مطلوب ولا يمكن أن يكون فارغاً.');
    }
    this.#name = value.trim();
  }

  get grade1() { return this.#grade1; }
  set grade1(value) { this.#grade1 = Student.#parsePercent(value, 'درجة المادة الأولى'); }

  get grade2() { return this.#grade2; }
  set grade2(value) { this.#grade2 = Student.#parsePercent(value, 'درجة المادة الثانية'); }

  get grade3() { return this.#grade3; }
  set grade3(value) { this.#grade3 = Student.#parsePercent(value, 'درجة المادة الثالثة'); }

  get attendance() { return this.#attendance; }
  set attendance(value) { this.#attendance = Student.#parsePercent(value, 'نسبة الحضور'); }

  /** Average of the three ORIGINAL grades (computed on demand, never stored or modified). */
  get average() { return calculateAverage(this.#grade1, this.#grade2, this.#grade3); }
}

/* ---------- 2. Pure helper functions ---------- */
const GRACE_MIN = 40;   // inclusive
const GRACE_MAX = 49;   // inclusive
const GRACE_MARKS = 5;

const calculateAverage = (a, b, c) => (a + b + c) / 3;
const formatNumber = (n) => n.toFixed(2);

/** Grace Committee: filter -> map -> reduce. Returns a NEW result; students are never modified. */
function runGraceCommittee(students) {
  // filter(): original average in [40, 49]
  const eligible = students.filter(s => s.average >= GRACE_MIN && s.average <= GRACE_MAX);

  // map(): new plain objects; the +5 is added to a copy of the average only
  const adjusted = eligible.map(s => ({
    name: s.name,
    originalAverage: s.average,
    adjustedAverage: s.average + GRACE_MARKS
  }));

  // reduce(): sum of adjusted averages, with division-by-zero protection
  const sum = adjusted.reduce((total, item) => total + item.adjustedAverage, 0);
  const overallAdjustedAverage = adjusted.length > 0 ? sum / adjusted.length : null;

  return { adjusted, overallAdjustedAverage };
}

/* ---------- 3. Application state ---------- */
const studentsList = [];

/* ---------- 4. DOM code (skipped when the file is loaded by Node for testing) ---------- */
if (typeof document !== 'undefined') {
  const el = {
    name: document.getElementById('studentName'),
    grade1: document.getElementById('grade1'),
    grade2: document.getElementById('grade2'),
    grade3: document.getElementById('grade3'),
    attendance: document.getElementById('attendance'),
    errorBox: document.getElementById('errorBox'),
    successBox: document.getElementById('successBox'),
    tableBody: document.getElementById('studentsTableBody'),
    reportArea: document.getElementById('reportArea'),
    statTotal: document.getElementById('statTotal'),
    statEligible: document.getElementById('statEligible'),
    statAverage: document.getElementById('statAverage'),
    addBtn: document.getElementById('addStudentBtn'),
    graceBtn: document.getElementById('graceBtn')
  };

  function showMessage(box, text) {
    el.errorBox.classList.add('d-none');
    el.successBox.classList.add('d-none');
    box.textContent = text;            // textContent: safe against HTML injection
    box.classList.remove('d-none');
  }
  const showError = (text) => showMessage(el.errorBox, text);
  const showSuccess = (text) => showMessage(el.successBox, text);

  function createCell(text, className) {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function renderTable() {
    el.tableBody.replaceChildren();
    if (studentsList.length === 0) {
      const row = document.createElement('tr');
      const cell = createCell('لا يوجد طلاب مسجلون بعد. أدخل بيانات أول طالب من النموذج.', 'empty-state');
      cell.colSpan = 7;
      row.appendChild(cell);
      el.tableBody.appendChild(row);
      return;
    }
    studentsList.forEach((s, index) => {
      const row = document.createElement('tr');
      row.append(
        createCell(index + 1),
        createCell(s.name, 'text-start fw-semibold'),
        createCell(s.grade1), createCell(s.grade2), createCell(s.grade3),
        createCell(formatNumber(s.average), 'fw-bold'),
        createCell(`${s.attendance}%`)
      );
      el.tableBody.appendChild(row);
    });
  }

  function renderStats() {
    const total = studentsList.length;
    el.statTotal.textContent = total;
    el.statEligible.textContent = runGraceCommittee(studentsList).adjusted.length;
    el.statAverage.textContent = total === 0 ? '—'
      : formatNumber(studentsList.reduce((sum, s) => sum + s.average, 0) / total);
  }

  function clearForm() {
    [el.name, el.grade1, el.grade2, el.grade3, el.attendance].forEach(i => { i.value = ''; });
    el.name.focus();
  }

  function addStudent() {
    try {
      // Raw string values go straight to the class, which validates them
      const student = new Student(el.name.value, el.grade1.value, el.grade2.value, el.grade3.value, el.attendance.value);
      studentsList.push(student);
      renderTable();
      renderStats();
      clearForm();                                   // only after success
      showSuccess(`تمت إضافة الطالب «${student.name}» بنجاح.`);
    } catch (error) {
      showError(error.message);                      // the form keeps its values
    }
  }

  function renderReport() {
    el.reportArea.replaceChildren();
    el.reportArea.className = '';
    if (studentsList.length === 0) {
      el.reportArea.className = 'report-empty';
      el.reportArea.textContent = 'لا يوجد طلاب مسجلون. أضف طلاباً أولاً ثم فعّل لجنة الرأفة.';
      showError('لا يمكن تفعيل لجنة الرأفة لأنه لا يوجد طلاب مسجلون.');
      return;
    }
    const { adjusted, overallAdjustedAverage } = runGraceCommittee(studentsList);
    if (adjusted.length === 0) {
      el.reportArea.className = 'report-empty';
      el.reportArea.textContent = `لا يوجد طلاب مؤهلون للجنة الرأفة (المتوسط بين ${GRACE_MIN} و ${GRACE_MAX}).`;
      showSuccess('تم تفعيل لجنة الرأفة: لا يوجد طلاب مؤهلون حالياً.');
      return;
    }

    // Template literal builds the report text
    const summary = document.createElement('div');
    summary.className = 'report-summary';
    summary.textContent = `عدد الطلاب المؤهلين: ${adjusted.length} — المتوسط العام بعد إضافة ${GRACE_MARKS} درجات: ${formatNumber(overallAdjustedAverage)}`;
    el.reportArea.appendChild(summary);

    const wrapper = document.createElement('div');
    wrapper.className = 'table-responsive';
    const table = document.createElement('table');
    table.className = 'table align-middle text-center mb-0';
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['اسم الطالب', 'المتوسط الأصلي', 'المتوسط بعد الرأفة'].forEach(t => {
      const th = document.createElement('th');
      th.textContent = t;
      headRow.appendChild(th);
    });
    head.appendChild(headRow);
    const body = document.createElement('tbody');
    adjusted.forEach(item => {
      const row = document.createElement('tr');
      row.append(
        createCell(item.name, 'fw-semibold'),
        createCell(formatNumber(item.originalAverage)),
        createCell(formatNumber(item.adjustedAverage), 'fw-bold')
      );
      body.appendChild(row);
    });
    table.append(head, body);
    wrapper.appendChild(table);
    el.reportArea.appendChild(wrapper);
    showSuccess(`تم تفعيل لجنة الرأفة: ${adjusted.length} طالب مؤهل.`);
  }

  el.addBtn.addEventListener('click', addStudent);
  el.graceBtn.addEventListener('click', renderReport);
  document.getElementById('studentForm').addEventListener('submit', e => { e.preventDefault(); addStudent(); });
  renderTable();
  renderStats();
}

if (typeof module !== 'undefined') module.exports = { Student, runGraceCommittee, calculateAverage };
