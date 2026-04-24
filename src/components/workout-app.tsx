"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";

type AppMode = "training" | "config";
type ConfigTab = "plans" | "templates" | "users" | "certs";

type Person = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

type Exercise = {
  id: string;
  sortOrder: number;
  name: string;
  machine: string | null;
  machineSetting: string | null;
  targetWeight: number | null;
  targetReps: number | null;
  targetSets: number | null;
  showMachine: boolean;
  showMachineSetting: boolean;
  showWeight: boolean;
  showReps: boolean;
  showSets: boolean;
};

type PersonPlan = {
  id: string;
  personId: string;
  name: string;
  description: string | null;
  exercises: Exercise[];
};

type PlanTemplate = {
  id: string;
  name: string;
};

type PlanTemplateWithExercises = PlanTemplate & {
  description?: string | null;
  exercises: Array<{
    name: string;
    machine: string | null;
    machineSetting: string | null;
    targetWeight: number | null;
    targetReps: number | null;
    targetSets: number | null;
    showMachine: boolean;
    showMachineSetting: boolean;
    showWeight: boolean;
    showReps: boolean;
    showSets: boolean;
  }>;
};

type SessionExercise = {
  id: string;
  sortOrder: number;
  name: string;
  machine: string | null;
  machineSetting: string | null;
  targetWeight: number | null;
  targetReps: number | null;
  targetSets: number | null;
  showMachine: boolean;
  showMachineSetting: boolean;
  showWeight: boolean;
  showReps: boolean;
  showSets: boolean;
  completedSets: number;
  completed: boolean;
  actualWeight: number | null;
  actualReps: number | null;
};

type Session = {
  id: string;
  personId: string;
  personPlanId: string;
  status: "ACTIVE" | "COMPLETED";
  exercises: SessionExercise[];
};

type BootstrapPayload = {
  persons: Person[];
  templates: PlanTemplate[];
  plans: PersonPlan[];
  activeSessions: Session[];
};

type WorkoutAppProps = {
  mode?: AppMode;
};

const EMPTY_BOOTSTRAP: BootstrapPayload = {
  persons: [],
  templates: [],
  plans: [],
  activeSessions: [],
};

function normalizeText(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeInteger(value: string) {
  const parsed = normalizeNumber(value);
  if (parsed == null) {
    return null;
  }

  return Math.max(0, Math.round(parsed));
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error ?? "Request failed");
  }

  return body as T;
}

export function WorkoutApp({ mode = "training" }: WorkoutAppProps) {
  const [data, setData] = useState<BootstrapPayload>(EMPTY_BOOTSTRAP);
  const [activePersonId, setActivePersonId] = useState<string>("");
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [configTab, setConfigTab] = useState<ConfigTab>("plans");

  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanTemplateId, setNewPlanTemplateId] = useState<string>("");
  const [planTemplateTouched, setPlanTemplateTouched] = useState(false);
  const [showPlanList, setShowPlanList] = useState(true);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newUserName, setNewUserName] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const refreshData = async () => {
    const payload = await api<BootstrapPayload>("/api/bootstrap", { cache: "no-store" });
    setData(payload);
  };

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const payload = await api<BootstrapPayload>("/api/bootstrap", { cache: "no-store" });
        if (cancelled) {
          return;
        }

        setData(payload);

        if (mode === "config" && payload.persons.length > 0) {
          setActivePersonId((current) =>
            current && payload.persons.some((person) => person.id === current)
              ? current
              : payload.persons[0].id,
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Konnte Daten nicht laden");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [mode]);

  useEffect(() => {
    if (!planTemplateTouched && !newPlanTemplateId && data.templates.length > 0) {
      setNewPlanTemplateId(data.templates[0].id);
    }
  }, [data.templates, newPlanTemplateId, planTemplateTouched]);

  useEffect(() => {
    if (newPlanTemplateId && !data.templates.some((template) => template.id === newPlanTemplateId)) {
      setNewPlanTemplateId("");
    }
  }, [data.templates, newPlanTemplateId]);

  useEffect(() => {
    if (mode !== "config") {
      return;
    }

    setShowPlanList(true);
  }, [activePersonId, mode]);

  const plansForPerson = useMemo(
    () => data.plans.filter((plan) => plan.personId === activePersonId),
    [data.plans, activePersonId],
  );

  const selectedPlan = useMemo(
    () => plansForPerson.find((plan) => plan.id === selectedPlanId) ?? plansForPerson[0] ?? null,
    [plansForPerson, selectedPlanId],
  );

  const activeSession = useMemo(
    () => data.activeSessions.find((session) => session.personId === activePersonId) ?? null,
    [data.activeSessions, activePersonId],
  );

  const activePlan = useMemo(() => {
    if (!activeSession) {
      return null;
    }

    return data.plans.find((plan) => plan.id === activeSession.personPlanId) ?? null;
  }, [data.plans, activeSession]);

  useEffect(() => {
    if (mode !== "config") {
      return;
    }

    if (!plansForPerson.length) {
      setSelectedPlanId("");
      return;
    }

    if (!selectedPlanId || !plansForPerson.some((plan) => plan.id === selectedPlanId)) {
      setSelectedPlanId(plansForPerson[0].id);
    }
  }, [mode, plansForPerson, selectedPlanId]);

  const mutate = (run: () => Promise<void>) => {
    startTransition(async () => {
      setError(null);
      try {
        await run();
        await refreshData();
      } catch (mutationError) {
        setError(mutationError instanceof Error ? mutationError.message : "Aktion fehlgeschlagen");
      }
    });
  };

  const selectPersonForTraining = (personId: string) => {
    setActivePersonId(personId);

    const existingSession = data.activeSessions.find((session) => session.personId === personId);
    setPlanDialogOpen(!existingSession);
  };

  const startPlanForActivePerson = (planId: string) => {
    if (!activePersonId) {
      return;
    }

    mutate(async () => {
      await api<Session>("/api/sessions/start", {
        method: "POST",
        body: JSON.stringify({ personId: activePersonId, personPlanId: planId }),
      });
      setPlanDialogOpen(false);
    });
  };

  const createPlan = (startImmediately = false) => {
    if (!activePersonId || !newPlanName.trim()) {
      return;
    }

    mutate(async () => {
      const plan = await api<PersonPlan>("/api/person-plans", {
        method: "POST",
        body: JSON.stringify({
          personId: activePersonId,
          sourceTemplateId: newPlanTemplateId || null,
          name: newPlanName.trim(),
          description: null,
        }),
      });

      setNewPlanName("");
      setSelectedPlanId(plan.id);
      setShowPlanList(false);

      if (startImmediately) {
        await api<Session>("/api/sessions/start", {
          method: "POST",
          body: JSON.stringify({ personId: activePersonId, personPlanId: plan.id }),
        });
        setPlanDialogOpen(false);
      }
    });
  };

  const deleteSelectedPlan = () => {
    if (!selectedPlan) {
      return;
    }

    const confirmDelete = window.confirm(
      `Plan "${selectedPlan.name}" wirklich löschen? Alle enthaltenen Übungen werden entfernt.`,
    );

    if (!confirmDelete) {
      return;
    }

    mutate(async () => {
      await api(`/api/person-plans/${selectedPlan.id}`, {
        method: "DELETE",
      });
      setSelectedPlanId("");
      setShowPlanList(true);
    });
  };

  const createTemplateFromSelectedPlan = () => {
    if (!selectedPlan) {
      return;
    }

    const suggestedName = `${selectedPlan.name} Vorlage`;
    const templateName = window.prompt("Name für die neue Vorlage", suggestedName);

    if (templateName == null || !templateName.trim()) {
      return;
    }

    mutate(async () => {
      const createdTemplate = await api<PlanTemplateWithExercises>("/api/templates", {
        method: "POST",
        body: JSON.stringify({
          name: templateName.trim(),
          description: `Vorlage aus Plan: ${selectedPlan.name}`,
          exercises: [...selectedPlan.exercises]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((exercise) => ({
              name: exercise.name,
              machine: exercise.machine,
              machineSetting: exercise.machineSetting,
              targetWeight: exercise.targetWeight,
              targetReps: exercise.targetReps,
              targetSets: exercise.targetSets,
              showMachine: exercise.showMachine,
              showMachineSetting: exercise.showMachineSetting,
              showWeight: exercise.showWeight,
              showReps: exercise.showReps,
              showSets: exercise.showSets,
            })),
        }),
      });

      setPlanTemplateTouched(true);
      setNewPlanTemplateId(createdTemplate.id);
    });
  };

  const deleteTemplate = (templateId: string, templateName: string) => {
    const confirmDelete = window.confirm(
      `Vorlage "${templateName}" wirklich löschen? Bestehende Pläne bleiben erhalten.`,
    );

    if (!confirmDelete) {
      return;
    }

    mutate(async () => {
      await api(`/api/templates/${templateId}`, {
        method: "DELETE",
      });

      if (newPlanTemplateId === templateId) {
        setPlanTemplateTouched(true);
        setNewPlanTemplateId("");
      }
    });
  };

  const createUser = () => {
    if (!newUserName.trim()) {
      return;
    }

    mutate(async () => {
      const person = await api<Person>("/api/persons", {
        method: "POST",
        body: JSON.stringify({ name: newUserName.trim() }),
      });
      setNewUserName("");
      if (mode === "config") {
        setActivePersonId(person.id);
        setConfigTab("plans");
      }
    });
  };

  const addExerciseToPlan = () => {
    if (!selectedPlan || !newExerciseName.trim()) {
      return;
    }

    mutate(async () => {
      await api(`/api/person-plans/${selectedPlan.id}/exercises`, {
        method: "POST",
        body: JSON.stringify({
          name: newExerciseName.trim(),
          machine: null,
          machineSetting: null,
          targetWeight: null,
          targetReps: null,
          targetSets: 3,
          showMachine: true,
          showMachineSetting: true,
          showWeight: true,
          showReps: true,
          showSets: true,
        }),
      });
      setNewExerciseName("");
    });
  };

  const updatePlanExercise = (
    exerciseId: string,
    payload: Record<string, string | number | boolean | null | undefined>,
  ) => {
    if (!selectedPlan) {
      return;
    }

    mutate(async () => {
      await api(`/api/person-plans/${selectedPlan.id}/exercises/${exerciseId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    });
  };

  const deletePlanExercise = (exerciseId: string) => {
    if (!selectedPlan) {
      return;
    }

    mutate(async () => {
      await api(`/api/person-plans/${selectedPlan.id}/exercises/${exerciseId}`, {
        method: "DELETE",
      });
    });
  };

  const updateSessionExercise = (
    exerciseId: string,
    payload: Record<string, string | number | boolean | null | undefined>,
  ) => {
    if (!activeSession) {
      return;
    }

    mutate(async () => {
      await api(`/api/sessions/${activeSession.id}/exercises/${exerciseId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    });
  };

  const checkSet = (exerciseId: string, delta: 1 | -1) => {
    if (!activeSession) {
      return;
    }

    mutate(async () => {
      await api(`/api/sessions/${activeSession.id}/exercises/${exerciseId}/check`, {
        method: "POST",
        body: JSON.stringify({ delta }),
      });
    });
  };

  const completeSession = () => {
    if (!activeSession) {
      return;
    }

    mutate(async () => {
      await api(`/api/sessions/${activeSession.id}/complete`, {
        method: "POST",
        body: JSON.stringify({}),
      });
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-bg px-3 py-3 text-slate-900 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-[1220px]">
          <header className="top-strip">
            <p className="top-strip-kicker">Fitness Flow</p>
            <h1 className="top-strip-title">{mode === "config" ? "Config-Modus" : "Trainingsmodus"}</h1>
            <p className="top-strip-subtitle">Lade Trainingsdaten...</p>
          </header>
        </div>
      </div>
    );
  }

  if (mode === "training") {
    const selectedPerson = data.persons.find((person) => person.id === activePersonId) ?? null;

    return (
      <div className="min-h-screen bg-app-bg px-3 py-3 text-slate-900 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-[1220px] space-y-5">
          <header className="top-strip relative">
            <p className="top-strip-kicker">Fitness Flow</p>
            <h1 className="top-strip-title">Trainingsmodus</h1>
            <p className="top-strip-subtitle">
              Benutzer wählen, Plan starten und Training direkt durchführen.
            </p>
            <Link
              href="/config"
              className="soft-btn absolute right-4 top-4 px-2.5 py-1 text-sm"
              aria-label="Zum Config-Modus"
            >
              ⚙
            </Link>
          </header>

          <section className="panel-surface">
            <h2 className="section-title">Benutzer wechseln</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {data.persons.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => selectPersonForTraining(person.id)}
                  className={`choice-btn text-left text-sm ${person.id === activePersonId ? "choice-btn-active" : ""}`}
                >
                  {person.name}
                </button>
              ))}
            </div>
          </section>

          {error ? <div className="error-banner">{error}</div> : null}

          {activeSession && selectedPerson ? (
            <section className="panel-surface space-y-4">
              <div className="panel-divider flex flex-wrap items-center justify-between gap-2 pb-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">{selectedPerson.name}</h2>
                  <p className="muted-text text-sm">{activePlan?.name ?? "Laufendes Training"}</p>
                </div>
                <button
                  type="button"
                  onClick={completeSession}
                  className="success-btn"
                  disabled={isPending}
                >
                  Training beenden
                </button>
              </div>

              <div className="space-y-3">
                {[...activeSession.exercises]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((exercise) => {
                    const targetSets = exercise.targetSets ?? 0;

                    return (
                      <div
                        key={exercise.id}
                        className={`exercise-row ${exercise.completed ? "exercise-row-complete" : ""}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-base font-semibold">{exercise.name}</p>
                            <div className="mt-1 flex flex-wrap gap-3 text-xs muted-text">
                              {exercise.showMachine && exercise.machine ? (
                                <span>Gerät: {exercise.machine}</span>
                              ) : null}
                              {exercise.showMachineSetting && exercise.machineSetting ? (
                                <span>Einstellung: {exercise.machineSetting}</span>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="set-check-btn set-check-btn-primary"
                              onClick={() => checkSet(exercise.id, 1)}
                              disabled={isPending}
                            >
                              Satz abhaken
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2 sm:grid-cols-3 md:grid-cols-5">
                          {exercise.showWeight ? (
                            <label className="field-label block text-xs">
                              Gewicht (Ist)
                              <input
                                className="field mt-1"
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                min={0}
                                defaultValue={exercise.actualWeight ?? exercise.targetWeight ?? ""}
                                onBlur={(event) =>
                                  updateSessionExercise(exercise.id, {
                                    actualWeight: normalizeNumber(event.target.value),
                                  })
                                }
                              />
                            </label>
                          ) : null}

                          {exercise.showReps ? (
                            <label className="field-label block text-xs">
                              Wiederholungen (Ist)
                              <input
                                className="field mt-1"
                                type="number"
                                inputMode="numeric"
                                step="1"
                                min={0}
                                defaultValue={exercise.actualReps ?? exercise.targetReps ?? ""}
                                onBlur={(event) =>
                                  updateSessionExercise(exercise.id, {
                                    actualReps: normalizeInteger(event.target.value),
                                  })
                                }
                              />
                            </label>
                          ) : null}

                          {exercise.showSets ? (
                            <label className="field-label block text-xs">
                              Ziel-Sätze
                              <input
                                className="field mt-1"
                                type="number"
                                inputMode="numeric"
                                step="1"
                                min={0}
                                defaultValue={exercise.targetSets ?? ""}
                                onBlur={(event) =>
                                  updateSessionExercise(exercise.id, {
                                    targetSets: normalizeInteger(event.target.value),
                                  })
                                }
                              />
                            </label>
                          ) : null}
                        </div>

                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="text-slate-700">
                            Fortschritt: {exercise.completedSets}/{targetSets > 0 ? targetSets : "-"} Sätze
                          </span>
                          <span
                            className={`status-pill ${exercise.completed ? "status-pill-done" : "status-pill-open"}`}
                          >
                            {exercise.completed ? "Übung erledigt" : "offen"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ) : (
            <section className="panel-surface">
              <p className="muted-text text-sm">
                {activePersonId
                  ? "Kein laufendes Training. Wähle den Benutzer erneut, um einen Plan auszuwählen und sofort zu starten."
                  : "Wähle einen Benutzer, um direkt einen Plan zu starten."}
              </p>
            </section>
          )}

          {planDialogOpen && activePersonId ? (
            <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center p-4">
              <div className="panel-surface w-full max-w-2xl">
                <div className="panel-divider flex items-center justify-between gap-2 pb-3">
                  <h3 className="text-lg font-semibold">Plan auswählen und starten</h3>
                  <button
                    type="button"
                    onClick={() => setPlanDialogOpen(false)}
                    className="soft-btn px-2 py-1 text-xs"
                  >
                    Schließen
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  {plansForPerson.length > 0 ? (
                    plansForPerson.map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => startPlanForActivePerson(plan.id)}
                        className="choice-btn flex w-full items-center justify-between text-left"
                      >
                        <span>{plan.name}</span>
                        <span className="meta-caption text-xs">Starten</span>
                      </button>
                    ))
                  ) : (
                    <p className="muted-text text-sm">Noch kein Plan vorhanden. Erstelle direkt einen neuen Plan.</p>
                  )}
                </div>

                <div className="panel-divider mt-4 pt-3">
                  <p className="section-title text-sm">Neuen Plan anlegen</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <select
                      value={newPlanTemplateId}
                      onChange={(event) => {
                        setPlanTemplateTouched(true);
                        setNewPlanTemplateId(event.target.value);
                        const template = data.templates.find((item) => item.id === event.target.value);
                        if (template && !newPlanName) {
                          setNewPlanName(template.name);
                        }
                      }}
                      className="field"
                    >
                      {data.templates.map((template) => (
                        <option value={template.id} key={template.id}>
                          {template.name}
                        </option>
                      ))}
                      <option value="">Ohne Vorlage</option>
                    </select>
                    <input
                      value={newPlanName}
                      onChange={(event) => setNewPlanName(event.target.value)}
                      className="field"
                      placeholder="Planname"
                    />
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => createPlan(true)}
                      disabled={isPending}
                    >
                      Erstellen & starten
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const selectedPerson = data.persons.find((person) => person.id === activePersonId) ?? null;

  return (
    <div className="min-h-screen bg-app-bg px-3 py-3 text-slate-900 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-[1400px] space-y-5">
        <header className="top-strip flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="top-strip-kicker">Fitness Flow</p>
            <h1 className="top-strip-title">Config-Modus</h1>
            <p className="top-strip-subtitle">Pläne und Benutzer getrennt verwalten.</p>
          </div>
          <Link href="/" className="soft-btn text-sm">
            Zurück zum Training
          </Link>
        </header>

        {error ? <div className="error-banner">{error}</div> : null}

        <section className="panel-surface space-y-4">
          <div className="segment-control inline-flex p-1">
            <button
              type="button"
              className={`segment-btn px-3 py-1.5 text-sm ${configTab === "plans" ? "segment-btn-active" : ""}`}
              onClick={() => setConfigTab("plans")}
            >
              Pläne
            </button>
            <button
              type="button"
              className={`segment-btn px-3 py-1.5 text-sm ${configTab === "templates" ? "segment-btn-active" : ""}`}
              onClick={() => setConfigTab("templates")}
            >
              Vorlagen
            </button>
            <button
              type="button"
              className={`segment-btn px-3 py-1.5 text-sm ${configTab === "users" ? "segment-btn-active" : ""}`}
              onClick={() => setConfigTab("users")}
            >
              Benutzer
            </button>
            <button
              type="button"
              className={`segment-btn px-3 py-1.5 text-sm ${configTab === "certs" ? "segment-btn-active" : ""}`}
              onClick={() => setConfigTab("certs")}
            >
              Zertifikat
            </button>
          </div>

          {configTab === "users" ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Benutzerverwaltung</h2>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {data.persons.map((person) => (
                  <div key={person.id} className="choice-btn px-3 py-2 text-sm text-slate-800">
                    {person.name}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newUserName}
                  onChange={(event) => setNewUserName(event.target.value)}
                  className="field"
                  placeholder="Neuer Benutzer"
                />
                <button type="button" className="action-btn" onClick={createUser} disabled={isPending}>
                  Anlegen
                </button>
              </div>
            </div>
          ) : configTab === "templates" ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Vorlagenverwaltung</h2>
              <p className="muted-text text-sm">
                Vorlagen stehen für neue Pläne zur Verfügung und können hier gepflegt oder gelöscht
                werden.
              </p>
              {data.templates.length > 0 ? (
                <div className="mt-1 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {data.templates.map((template) => (
                    <div
                      key={template.id}
                      className="choice-btn flex items-center justify-between gap-2 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-800">{template.name}</span>
                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => deleteTemplate(template.id, template.name)}
                        disabled={isPending}
                      >
                        Löschen
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text text-sm">Noch keine Vorlagen vorhanden.</p>
              )}
            </div>
          ) : configTab === "certs" ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Zertifikat</h2>
              <p className="muted-text text-sm">
                Für lokale HTTPS-Nutzung auf Tablets und Smartphones zuerst das Root-Zertifikat
                herunterladen und auf dem Gerät als vertrauenswürdig installieren.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/api/certs/local-root"
                  download
                  className="action-btn inline-flex items-center justify-center"
                >
                  Zertifikat herunterladen
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="section-title text-sm">Benutzer für Planverwaltung</h2>
                <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {data.persons.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => setActivePersonId(person.id)}
                      className={`choice-btn text-left text-sm ${person.id === activePersonId ? "choice-btn-active" : ""}`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              {!activePersonId ? (
                <p className="muted-text text-sm">Wähle zuerst einen Benutzer.</p>
              ) : (
                <>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select
                      value={newPlanTemplateId}
                      onChange={(event) => {
                        setPlanTemplateTouched(true);
                        setNewPlanTemplateId(event.target.value);
                        const template = data.templates.find((item) => item.id === event.target.value);
                        if (template && !newPlanName) {
                          setNewPlanName(template.name);
                        }
                      }}
                      className="field"
                    >
                      {data.templates.map((template) => (
                        <option value={template.id} key={template.id}>
                          {template.name}
                        </option>
                      ))}
                      <option value="">Ohne Vorlage</option>
                    </select>
                    <input
                      value={newPlanName}
                      onChange={(event) => setNewPlanName(event.target.value)}
                      className="field"
                      placeholder="Planname"
                    />
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => createPlan(false)}
                      disabled={isPending}
                    >
                      Plan hinzufügen
                    </button>
                  </div>

                  <div className={`grid gap-4 ${showPlanList ? "md:grid-cols-[320px_minmax(0,1fr)]" : "grid-cols-1"}`}>
                    {showPlanList ? (
                      <div className="space-y-2">
                        <h3 className="section-title text-sm">
                          Pläne von {selectedPerson?.name ?? "-"}
                        </h3>
                        {selectedPlan ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="soft-btn"
                              onClick={createTemplateFromSelectedPlan}
                              disabled={isPending}
                            >
                              Als Vorlage speichern
                            </button>
                            <button
                              type="button"
                              className="danger-btn"
                              onClick={deleteSelectedPlan}
                              disabled={isPending}
                            >
                              Plan löschen
                            </button>
                          </div>
                        ) : null}
                        {plansForPerson.length > 0 ? (
                          plansForPerson.map((plan) => (
                            <button
                              key={plan.id}
                              type="button"
                              onClick={() => {
                                setSelectedPlanId(plan.id);
                                setShowPlanList(false);
                              }}
                              className={`choice-btn w-full text-left ${selectedPlan?.id === plan.id ? "choice-btn-active" : ""}`}
                            >
                              <span className="text-sm font-medium">{plan.name}</span>
                            </button>
                          ))
                        ) : (
                          <p className="muted-text text-sm">Noch keine Pläne vorhanden.</p>
                        )}
                      </div>
                    ) : null}

                    <div className="min-w-0">
                      {!selectedPlan ? (
                        <div className="space-y-2">
                          <button
                            type="button"
                            className="soft-btn inline-flex items-center gap-2"
                            onClick={() => setShowPlanList(true)}
                          >
                            <span aria-hidden>☰</span>
                            Pläne anzeigen
                          </button>
                          <p className="muted-text text-sm">Wähle einen Plan zum Bearbeiten.</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="soft-btn px-2.5 py-1 text-sm"
                                onClick={() => setShowPlanList((current) => !current)}
                                aria-label={showPlanList ? "Planliste ausblenden" : "Planliste einblenden"}
                              >
                                ☰
                              </button>
                              <h3 className="text-lg font-semibold">{selectedPlan.name}</h3>
                            </div>
                            <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
                              <input
                                value={newExerciseName}
                                onChange={(event) => setNewExerciseName(event.target.value)}
                                className="field field-compact"
                                placeholder="Neue Übung"
                              />
                              <button
                                type="button"
                                className="action-btn action-btn-compact"
                                onClick={addExerciseToPlan}
                                disabled={isPending}
                              >
                                Hinzufügen
                              </button>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {[...selectedPlan.exercises]
                              .sort((a, b) => a.sortOrder - b.sortOrder)
                              .map((exercise) => (
                                <div key={exercise.id} className="exercise-row">
                                  <div className="grid gap-2 md:grid-cols-10">
                                    <div className="space-y-2 md:col-span-3">
                                      <input
                                        className="field"
                                        defaultValue={exercise.name}
                                        onBlur={(event) => {
                                          const value = normalizeText(event.target.value);
                                          if (value && value !== exercise.name) {
                                            updatePlanExercise(exercise.id, { name: value });
                                          }
                                        }}
                                      />
                                      <button
                                        type="button"
                                        onClick={() => deletePlanExercise(exercise.id)}
                                        className="danger-btn w-full"
                                      >
                                        Löschen
                                      </button>
                                    </div>

                                    <div className="space-y-2 md:col-span-2">
                                      <input
                                        className="field"
                                        defaultValue={exercise.machine ?? ""}
                                        placeholder="Gerät"
                                        onBlur={(event) =>
                                          updatePlanExercise(exercise.id, {
                                            machine: normalizeText(event.target.value),
                                          })
                                        }
                                      />
                                      <label className="muted-text inline-flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          checked={exercise.showMachine}
                                          onChange={(event) =>
                                            updatePlanExercise(exercise.id, {
                                              showMachine: event.target.checked,
                                            })
                                          }
                                        />
                                        Gerät sichtbar
                                      </label>
                                    </div>

                                    <div className="space-y-2 md:col-span-2">
                                      <input
                                        className="field"
                                        defaultValue={exercise.machineSetting ?? ""}
                                        placeholder="Einstellung"
                                        onBlur={(event) =>
                                          updatePlanExercise(exercise.id, {
                                            machineSetting: normalizeText(event.target.value),
                                          })
                                        }
                                      />
                                      <label className="muted-text inline-flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          checked={exercise.showMachineSetting}
                                          onChange={(event) =>
                                            updatePlanExercise(exercise.id, {
                                              showMachineSetting: event.target.checked,
                                            })
                                          }
                                        />
                                        Einstellung sichtbar
                                      </label>
                                    </div>

                                    <div className="space-y-2 md:col-span-1">
                                      <input
                                        className="field"
                                        type="number"
                                        inputMode="decimal"
                                        step="0.5"
                                        min={0}
                                        defaultValue={exercise.targetWeight ?? ""}
                                        placeholder="kg"
                                        onBlur={(event) =>
                                          updatePlanExercise(exercise.id, {
                                            targetWeight: normalizeNumber(event.target.value),
                                          })
                                        }
                                      />
                                      <label className="muted-text inline-flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          checked={exercise.showWeight}
                                          onChange={(event) =>
                                            updatePlanExercise(exercise.id, {
                                              showWeight: event.target.checked,
                                            })
                                          }
                                        />
                                        Gewicht
                                      </label>
                                    </div>

                                    <div className="space-y-2 md:col-span-1">
                                      <input
                                        className="field"
                                        type="number"
                                        inputMode="numeric"
                                        step="1"
                                        min={0}
                                        defaultValue={exercise.targetReps ?? ""}
                                        placeholder="Wdh"
                                        onBlur={(event) =>
                                          updatePlanExercise(exercise.id, {
                                            targetReps: normalizeInteger(event.target.value),
                                          })
                                        }
                                      />
                                      <label className="muted-text inline-flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          checked={exercise.showReps}
                                          onChange={(event) =>
                                            updatePlanExercise(exercise.id, {
                                              showReps: event.target.checked,
                                            })
                                          }
                                        />
                                        Wdh
                                      </label>
                                    </div>

                                    <div className="space-y-2 md:col-span-1">
                                      <input
                                        className="field"
                                        type="number"
                                        inputMode="numeric"
                                        step="1"
                                        min={0}
                                        defaultValue={exercise.targetSets ?? ""}
                                        placeholder="Sätze"
                                        onBlur={(event) =>
                                          updatePlanExercise(exercise.id, {
                                            targetSets: normalizeInteger(event.target.value),
                                          })
                                        }
                                      />
                                      <label className="muted-text inline-flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          checked={exercise.showSets}
                                          onChange={(event) =>
                                            updatePlanExercise(exercise.id, {
                                              showSets: event.target.checked,
                                            })
                                          }
                                        />
                                        Sätze
                                      </label>
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
