export type ViewState =
  | { name: "feed" }
  | { name: "landing" }
  | { name: "login" }
  | { name: "register" }
  | { name: "create" }
  | { name: "edit"; id: string }
  | { name: "post"; id: string }
  | { name: "profile"; username: string }
  | { name: "edit-profile" }
  | { name: "topics" }
  | { name: "search" }
  | { name: "saved" }
  | { name: "notifications" }
  | { name: "admin" };

export type Filters = {
  q?: string;
  topic?: string;
  tag?: string;
  sort?: string;
  author?: string;
};

export function getInitialViewState(params: Pick<URLSearchParams, "get"> = new URLSearchParams(window.location.search)): { view: ViewState; filters: Filters } {
  const viewParam = params.get("view");
  const id = params.get("id");
  const username = params.get("username");
  const q = params.get("q") ?? undefined;
  const topic = params.get("topic") ?? undefined;
  const tag = params.get("tag") ?? undefined;
  const sort = params.get("sort") ?? undefined;

  let view: ViewState = { name: "feed" };

  if (viewParam === "landing") view = { name: "landing" };
  else if (viewParam === "login") view = { name: "login" };
  else if (viewParam === "register") view = { name: "register" };
  else if (viewParam === "create") view = { name: "create" };
  else if (viewParam === "edit" && id) view = { name: "edit", id };
  else if (viewParam === "post" && id) view = { name: "post", id };
  else if (viewParam === "profile" && username) view = { name: "profile", username };
  else if (viewParam === "edit-profile") view = { name: "edit-profile" };
  else if (viewParam === "topics") view = { name: "topics" };
  else if (viewParam === "search") view = { name: "search" };
  else if (viewParam === "saved") view = { name: "saved" };
  else if (viewParam === "notifications") view = { name: "notifications" };
  else if (viewParam === "admin") view = { name: "admin" };
  else if (q) view = { name: "search" };

  return { view, filters: { q, topic, tag, sort } };
}
