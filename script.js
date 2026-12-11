const PLACES_COUNT = 6;
const BARRIER_DELAY = 1400; // мс

// Модель парковки: состояние каждого места (false — свободно, true — занято)
class ParkingModel {
  constructor(count = PLACES_COUNT) {
    this.places = new Array(count).fill(false);
  }
  findFreePlace() {
    const i = this.places.indexOf(false);
    return i === -1 ? null : i;
  }
  findOccupiedPlace() {
    const i = this.places.indexOf(true);
    return i === -1 ? null : i;
  }
  occupy(i) { this.places[i] = true; }
  release(i) { this.places[i] = false; }
  get occupiedCount() { return this.places.filter(Boolean).length; }
  get freeCount() { return this.places.length - this.occupiedCount; }
}

// Программный контроллер: читает виртуальные датчики и принимает решения
class ParkingController {
  constructor(model) {
    this.model = model;
    this.barrierOpen = false;
    this.acceptedCars = 0;
    this.rejectedCars = 0;
    this.departedCars = 0;
  }
  processArrival() {
    const place = this.model.findFreePlace();
    if (place === null) {
      this.rejectedCars++;
      return { ok: false, message: "Парковка заполнена. Въезд запрещён." };
    }
    this.barrierOpen = true;
    this.model.occupy(place);
    this.acceptedCars++;
    return { ok: true, message: `Автомобиль принят. Назначено место № ${place + 1}.` };
  }
  processDeparture() {
    const place = this.model.findOccupiedPlace();
    if (place === null) {
      return { ok: false, message: "На парковке нет автомобилей для выезда." };
    }
    this.barrierOpen = true;
    this.model.release(place);
    this.departedCars++;
    return { ok: true, message: `Автомобиль выехал с места № ${place + 1}.` };
  }
  closeBarrier() { this.barrierOpen = false; }
}

// Интерфейс
const el = {
  places: document.getElementById("places"),
  summary: document.getElementById("summary"),
  barrierText: document.getElementById("barrier-text"),
  gate: document.getElementById("gate"),
  stats: document.getElementById("stats"),
  log: document.getElementById("log"),
};

let model, controller, barrierTimer = null;

// Создаём блоки мест один раз
const placeEls = Array.from({ length: PLACES_COUNT }, () => {
  const div = document.createElement("div");
  div.className = "place";
  el.places.appendChild(div);
  return div;
});

function log(message) {
  el.log.textContent += message + "\n";
  el.log.scrollTop = el.log.scrollHeight;
}

function refresh() {
  model.places.forEach((occupied, i) => {
    placeEls[i].className = "place" + (occupied ? " occupied" : "");
    placeEls[i].innerHTML = `МЕСТО ${i + 1}<br>${occupied ? "ЗАНЯТО" : "СВОБОДНО"}`;
  });

  el.summary.textContent =
    `Свободно: ${model.freeCount} из ${PLACES_COUNT}  |  Занято: ${model.occupiedCount} из ${PLACES_COUNT}`;

  if (controller.barrierOpen) {
    el.barrierText.textContent = "Шлагбаум: ОТКРЫТ — контроллер разрешил проезд";
    el.gate.textContent = "ШЛАГБАУМ ОТКРЫТ";
    el.gate.className = "gate open";
  } else {
    el.barrierText.textContent = "Шлагбаум: ЗАКРЫТ";
    el.gate.textContent = "ШЛАГБАУМ ЗАКРЫТ";
    el.gate.className = "gate closed";
  }

  el.stats.textContent =
    `Принято автомобилей: ${controller.acceptedCars}  |  ` +
    `Отказано во въезде: ${controller.rejectedCars}  |  ` +
    `Выехало автомобилей: ${controller.departedCars}`;
}

function showBarrierThenClose() {
  clearTimeout(barrierTimer);
  refresh();
  barrierTimer = setTimeout(() => {
    controller.closeBarrier();
    barrierTimer = null;
    refresh();
    log("Шлагбаум автоматически закрыт.");
  }, BARRIER_DELAY);
}

function carArrives() {
  const r = controller.processArrival();
  log("Датчик въезда: автомобиль обнаружен.");
  log("Контроллер: " + r.message);
  r.ok ? showBarrierThenClose() : refresh();
}

function carLeaves() {
  const r = controller.processDeparture();
  log("Датчик выезда: запрос на выезд.");
  log("Контроллер: " + r.message);
  r.ok ? showBarrierThenClose() : refresh();
}

function reset() {
  clearTimeout(barrierTimer);
  barrierTimer = null;
  model = new ParkingModel();
  controller = new ParkingController(model);
  refresh();
  log("Модель сброшена. Все места свободны.");
}

document.getElementById("btn-arrive").addEventListener("click", carArrives);
document.getElementById("btn-leave").addEventListener("click", carLeaves);
document.getElementById("btn-reset").addEventListener("click", reset);

model = new ParkingModel();
controller = new ParkingController(model);
refresh();
log("Система запущена. Парковка свободна.");
