import assert from "node:assert/strict";
import test from "node:test";
import { getInitialViewState } from "../components/navigation";

test("navegación directa y filtros", () => {
  const parse = (query: string) => getInitialViewState(new URLSearchParams(query));
  for (const name of ["landing", "login", "register", "create", "edit-profile", "topics", "search", "saved", "notifications", "admin"]) {
    assert.deepEqual(parse("view=" + name).view, { name });
  }
  for (const name of ["post", "edit"]) {
    assert.deepEqual(parse("view=" + name + "&id=42").view, { name, id: "42" });
    assert.equal(parse("view=" + name).view.name, "feed");
  }
  assert.deepEqual(parse("view=profile&username=elena_ts").view, { name: "profile", username: "elena_ts" });
  assert.equal(parse("view=profile").view.name, "feed");
  assert.equal(parse("view=unknown").view.name, "feed");
  const search = parse("q=C%2B%2B&topic=general&tag=cpp&sort=new");
  assert.equal(search.view.name, "search");
  assert.deepEqual(search.filters, { q: "C++", topic: "general", tag: "cpp", sort: "new" });
});
