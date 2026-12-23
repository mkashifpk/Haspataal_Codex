import { useEffect, useId, useMemo, useState } from "react";
import { ApiError } from "../bridge";
import { DialogFrame, Empty, Field, useLoad } from "../components";
import type { EstablishmentOut } from "../generated/facility_profile";
import { statusBoard, type TheaterBoardOut } from "../generated/ot_board";
import { bilingual as t } from "../i18n";
import {
  explainOtBoardError,
  formatDurationMinutes,
  getOtBoardScreenView,
  getStateBadgeInfo,
  sortTheatersForBoard,
} from "../ot-board-policy";
import { UiIcon } from "../UiIcon";

interface OTBoardProps {
  establishment?: EstablishmentOut | null;
  connected?: boolean;
  stream?: string | null;
  timeZone?: string;
  onNavigate?: (screenId: string) => void;
  onNavigateScreen?: (screenId: string) => void;
}

const roomStates = [
  "InSurgery",
  "Available",
  "CleaningPrep",
  "EmergencyHold",
  "OutOfService",
] satisfies TheaterBoardOut["current_state"][];
const noTheaters: TheaterBoardOut[] = [];

function stateLabel(state: TheaterBoardOut["current_state"]) {
  const { label, labelUr } = getStateBadgeInfo(state);
  return t(label, labelUr);
}

function StateBadge({ state }: { state: TheaterBoardOut["current_state"] }) {
  return (
    <span className="ot-board-state" data-state={state}>
      <span className="ot-board-state-mark" aria-hidden="true">
        {state === "EmergencyHold" ? "!" : null}
      </span>
      {stateLabel(state)}
    </span>
  );
}

type RoomTime = (value: string | null) => string;

function RoomCases({ room, time }: { room: TheaterBoardOut; time: RoomTime }) {
  return (
    <dl className="ot-board-cases">
      <div>
        <dt>{t("Current case", "موجودہ آپریشن")}</dt>
        <dd>
          {room.active_procedure ? (
            <>
              <strong>
                <bdi>{room.active_procedure}</bdi>
              </strong>
              <span>
                {t("Started", "آغاز")} <bdi>{time(room.actual_start)}</bdi>
              </span>
              {room.actual_start && (
                <span>
                  {formatDurationMinutes(room.actual_start, t("en", "ur"))}
                </span>
              )}
              {room.expected_end && (
                <span>
                  {t("Estimated finish", "متوقع اختتام")}{" "}
                  <bdi>{time(room.expected_end)}</bdi>
                </span>
              )}
            </>
          ) : (
            <span>{t("No active procedure", "کوئی آپریشن جاری نہیں")}</span>
          )}
        </dd>
      </div>
      <div>
        <dt>{t("Next scheduled case", "اگلا مقررہ آپریشن")}</dt>
        <dd>
          {room.next_procedure ? (
            <>
              <strong>
                <bdi>{room.next_procedure}</bdi>
              </strong>
              {room.next_start && (
                <span>
                  <bdi>{time(room.next_start)}</bdi>
                </span>
              )}
            </>
          ) : (
            <span>{t("None scheduled", "کوئی آپریشن مقرر نہیں")}</span>
          )}
        </dd>
      </div>
    </dl>
  );
}

export function OTBoard({
  establishment,
  connected = true,
  stream,
  timeZone = "Asia/Karachi",
  onNavigate,
  onNavigateScreen,
}: OTBoardProps) {
  const navigate = onNavigate || onNavigateScreen;
  const view = getOtBoardScreenView(establishment);
  const boardAvailable = view !== "hidden";
  const [viewLayout, setViewLayout] = useState<"grid" | "table">("grid");
  const [filterState, setFilterState] = useState("");
  const [filterType, setFilterType] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectingId, setInspectingId] = useState<number>();
  const [revision, setRevision] = useState(0);
  const [dismissedError, setDismissedError] = useState<unknown>();
  const dialogTitleId = useId();

  const { data, error, loading, reload } = useLoad(
    () =>
      boardAvailable && connected ? statusBoard() : Promise.resolve(undefined),
    [boardAvailable, connected, revision],
  );
  useEffect(() => {
    if (!boardAvailable || !connected || !window.terminal) return;
    return window.terminal.subscribe((event) => {
      if (
        (event.type === "event" && event.event_type === "ot.status.updated") ||
        (event.type === "stream" && event.resync)
      ) {
        setRevision((current) => current + 1);
      }
    });
  }, [boardAvailable, connected]);

  const theaters = data ?? noTheaters;
  const theaterTypes = useMemo(
    () =>
      [
        ...new Set(theaters.map((room) => room.theater_type).filter(Boolean)),
      ].sort(),
    [theaters],
  );
  const activeType = theaterTypes.includes(filterType) ? filterType : "";
  const filteredTheaters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sortTheatersForBoard(theaters).filter(
      (room) =>
        (!filterState || room.current_state === filterState) &&
        (!activeType || room.theater_type === activeType) &&
        (!query ||
          [
            room.name,
            room.code,
            room.active_procedure,
            room.next_procedure,
          ].some((value) => value?.toLowerCase().includes(query))),
    );
  }, [theaters, filterState, activeType, searchQuery]);
  const selectedTheater = connected
    ? filteredTheaters.find((room) => room.ot_id === inspectingId)
    : undefined;
  const clock = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
      }),
    [timeZone],
  );
  const time: RoomTime = (value) =>
    value ? clock.format(new Date(value)) : "—";
  const errorCopy = error
    ? explainOtBoardError(
        error instanceof ApiError
          ? (error.response.error?.code ?? "NETWORK_ERROR")
          : "NETWORK_ERROR",
      )
    : undefined;
  const inspect = (room: TheaterBoardOut) => (
    <button
      type="button"
      data-help="ot_board.inspect_theater_button"
      aria-label={t(`Inspect ${room.name}`, `${room.name} کا معائنہ`)}
      onClick={() => setInspectingId(room.ot_id)}
    >
      {t("Inspect", "معائنہ")}
    </button>
  );

  useEffect(() => {
    if (!selectedTheater) setInspectingId(undefined);
  }, [selectedTheater]);

  return (
    <section className="ot-board">
      <header className="ot-board-header">
        <h1>
          {t("Live OT status board", "براہ راست آپریشن تھیٹر سٹیٹس بورڈ")}
        </h1>
        {boardAvailable && (
          <div className="ot-board-actions">
            {navigate && (
              <button
                type="button"
                data-help="ot_board.back_button"
                onClick={() => navigate("ot_scheduling")}
              >
                {t("Theatre scheduling", "تھیٹر شیڈولنگ")}
              </button>
            )}
            <button
              type="button"
              data-help="ot_board.toggle_view_mode"
              onClick={() =>
                setViewLayout((current) =>
                  current === "grid" ? "table" : "grid",
                )
              }
            >
              {viewLayout === "grid"
                ? t("Table view", "جدول کی ترتیب")
                : t("Grid view", "کارڈز کی ترتیب")}
            </button>
            <button
              type="button"
              className="primary"
              data-help="ot_board.refresh_button"
              onClick={reload}
              disabled={loading || !connected}
            >
              {t("Refresh board", "بورڈ تازہ کریں")}
            </button>
          </div>
        )}
      </header>

      {!boardAvailable ? (
        <Empty>
          {t(
            "The OT status board is unavailable.",
            "آپریشن تھیٹر سٹیٹس بورڈ دستیاب نہیں ہے۔",
          )}
        </Empty>
      ) : (
        <>
          {view === "open_work" && (
            <p className="notice">
              {t(
                "Surgery service is retiring. The board shows existing work.",
                "سرجری سروس بند ہو رہی ہے۔ بورڈ پر موجودہ کام دکھایا جا رہا ہے۔",
              )}
            </p>
          )}
          {!connected ? (
            <p className="notice" role="status">
              {t(
                "The board is offline. Reconnect to see current room status.",
                "بورڈ آف لائن ہے۔ کمروں کی موجودہ حالت دیکھنے کے لیے دوبارہ رابطہ کریں۔",
              )}
            </p>
          ) : (
            <>
              {!loading && !error && stream !== "Live" && (
                <p className="notice" role="status">
                  {t(
                    "Live updates are unavailable. Use Refresh board for current room status.",
                    "براہ راست اپ ڈیٹس دستیاب نہیں۔ کمروں کی موجودہ حالت کے لیے بورڈ تازہ کریں۔",
                  )}
                </p>
              )}
              {loading && (
                <p className="muted" role="status">
                  {t("Updating room status…", "کمروں کی حالت تازہ ہو رہی ہے…")}
                </p>
              )}
              {errorCopy && error !== dismissedError && (
                <div className="error ot-board-error" role="alert">
                  <span>{t(errorCopy.en, errorCopy.ur)}</span>
                  <button
                    type="button"
                    aria-label={t("Dismiss alert", "انتباہ بند کریں")}
                    data-help="ot_board.dismiss_alert_button"
                    onClick={() => setDismissedError(error)}
                  >
                    <UiIcon name="close" />
                  </button>
                </div>
              )}
              {!!error && data && (
                <p className="notice" role="status">
                  {t(
                    "Showing the last successful update. Refresh to check current room status.",
                    "آخری کامیاب اپ ڈیٹ دکھائی جا رہی ہے۔ کمروں کی موجودہ حالت کے لیے بورڈ تازہ کریں۔",
                  )}
                </p>
              )}
              {data && (
                <>
                  <dl className="ot-board-summary">
                    <div>
                      <dt>{t("Total theatres", "کل تھیٹر")}</dt>
                      <dd>{theaters.length}</dd>
                    </div>
                    {roomStates.map((state) => (
                      <div key={state}>
                        <dt>
                          <StateBadge state={state} />
                        </dt>
                        <dd>
                          {
                            theaters.filter(
                              (room) => room.current_state === state,
                            ).length
                          }
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="ot-board-filters">
                    <Field label={t("Room or procedure", "کمرہ یا آپریشن")}>
                      <input
                        data-help="ot_board.search_input"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                      />
                    </Field>
                    <Field label={t("Status", "حالت")}>
                      <select
                        data-help="ot_board.filter_state_select"
                        value={filterState}
                        onChange={(event) => setFilterState(event.target.value)}
                      >
                        <option value="">
                          {t("All statuses", "تمام حالتیں")}
                        </option>
                        {roomStates.map((state) => (
                          <option key={state} value={state}>
                            {stateLabel(state)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    {theaterTypes.length > 0 && (
                      <Field label={t("Theatre type", "تھیٹر کی قسم")}>
                        <select
                          data-help="ot_board.filter_type_select"
                          value={activeType}
                          onChange={(event) =>
                            setFilterType(event.target.value)
                          }
                        >
                          <option value="">
                            {t("All types", "تمام اقسام")}
                          </option>
                          {theaterTypes.map((type) => (
                            <option key={type}>{type}</option>
                          ))}
                        </select>
                      </Field>
                    )}
                  </div>

                  {filteredTheaters.length === 0 ? (
                    <Empty>
                      {theaters.length
                        ? t(
                            "No theatres match these filters.",
                            "ان فلٹرز سے کوئی تھیٹر نہیں ملا۔",
                          )
                        : t(
                            "No operating theatres were returned.",
                            "آپریشن تھیٹر کا کوئی ریکارڈ نہیں ملا۔",
                          )}
                    </Empty>
                  ) : viewLayout === "grid" ? (
                    <div className="ot-board-rooms">
                      {filteredTheaters.map((room) => (
                        <article className="ot-board-room" key={room.ot_id}>
                          <header>
                            <div>
                              <h2>
                                <bdi>{room.name}</bdi>
                              </h2>
                              <p className="muted">
                                <bdi>{room.code}</bdi> ·{" "}
                                <bdi>{room.theater_type}</bdi>
                              </p>
                            </div>
                            <StateBadge state={room.current_state} />
                          </header>
                          <RoomCases room={room} time={time} />
                          <footer>
                            <span className="muted">
                              {t("Status changed", "حالت بدلی")}{" "}
                              <bdi>{time(room.state_changed_at)}</bdi>
                            </span>
                            {inspect(room)}
                          </footer>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div
                      className="ot-board-table"
                      role="region"
                      aria-label={t(
                        "Theatre status table",
                        "تھیٹر کی حالت کا جدول",
                      )}
                      tabIndex={0}
                    >
                      <table>
                        <thead>
                          <tr>
                            <th scope="col">{t("Theatre", "تھیٹر")}</th>
                            <th scope="col">{t("Status", "حالت")}</th>
                            <th scope="col">
                              {t("Current case", "موجودہ آپریشن")}
                            </th>
                            <th scope="col">
                              {t("Start / elapsed", "آغاز / گزرا وقت")}
                            </th>
                            <th scope="col">
                              {t("Estimated finish", "متوقع اختتام")}
                            </th>
                            <th scope="col">
                              {t("Next scheduled case", "اگلا مقررہ آپریشن")}
                            </th>
                            <th scope="col">{t("Action", "کارروائی")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredTheaters.map((room) => (
                            <tr key={room.ot_id}>
                              <th scope="row">
                                <bdi>{room.name}</bdi>
                                <small>
                                  <bdi>{room.code}</bdi> ·{" "}
                                  <bdi>{room.theater_type}</bdi>
                                </small>
                              </th>
                              <td>
                                <StateBadge state={room.current_state} />
                              </td>
                              <td>
                                <bdi>{room.active_procedure ?? "—"}</bdi>
                              </td>
                              <td>
                                <bdi>{time(room.actual_start)}</bdi>
                                {room.actual_start && (
                                  <small>
                                    {formatDurationMinutes(
                                      room.actual_start,
                                      t("en", "ur"),
                                    )}
                                  </small>
                                )}
                              </td>
                              <td>
                                <bdi>{time(room.expected_end)}</bdi>
                              </td>
                              <td>
                                <bdi>{room.next_procedure ?? "—"}</bdi>
                                {room.next_start && (
                                  <small>
                                    <bdi>{time(room.next_start)}</bdi>
                                  </small>
                                )}
                              </td>
                              <td>{inspect(room)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}

      {boardAvailable && selectedTheater && (
        <DialogFrame
          className="ot-board-dialog"
          titleId={dialogTitleId}
          helpKey="ot_board.inspect_theater_button"
          onClose={() => setInspectingId(undefined)}
        >
          <div className="dialog-head">
            <h2 id={dialogTitleId}>
              <bdi>{selectedTheater.name}</bdi>
            </h2>
            <button
              type="button"
              data-help="ot_board.close_modal_button"
              aria-label={t("Close", "بند کریں")}
              onClick={() => setInspectingId(undefined)}
            >
              <UiIcon name="close" />
            </button>
          </div>
          <div className="ot-board-room-meta">
            <span className="muted">
              <bdi>{selectedTheater.code}</bdi> ·{" "}
              <bdi>{selectedTheater.theater_type}</bdi>
            </span>
            <StateBadge state={selectedTheater.current_state} />
          </div>
          <RoomCases room={selectedTheater} time={time} />
          <p className="muted">
            {t("Status changed", "حالت بدلی")}{" "}
            <bdi>{time(selectedTheater.state_changed_at)}</bdi>
          </p>
        </DialogFrame>
      )}
    </section>
  );
}
