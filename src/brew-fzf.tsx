import { List, ActionPanel, Action, Icon } from "@raycast/api";
import { useExec } from "@raycast/utils";
import { useState, useMemo, useEffect } from "react";

const BREW = "/opt/homebrew/bin/brew";
const TIMEOUT = 100;

interface Package {
  name: string;
  desc: string;
  type: "formula" | "cask";
}

function parseOutput(stdout: string, type: "formula" | "cask"): Package[] {
  return stdout
    .split("\n")
    .filter((line) => line && !line.startsWith("==>"))
    .map((line) => {
      const colon = line.indexOf(":");
      if (colon === -1) {
        return { name: line.trim(), desc: "", type };
      }

      return {
        name: line.slice(0, colon).trim(),
        desc: line.slice(colon + 1).trim(),
        type,
      };
    })
    .filter((p) => p.name.length > 0);
}

export default function BrewFzf() {
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchText), TIMEOUT);
    return () => clearTimeout(timer);
  }, [searchText]);

  const searching = debouncedSearch.trim().length > 1;

  const { data: formulaRaw, isLoading: loadingFormula } = useExec(
    BREW,
    ["search", "--formula", "--desc", debouncedSearch],
    { execute: searching },
  );

  const { data: caskRaw, isLoading: loadingCask } = useExec(
    BREW,
    ["search", "--cask", "--desc", debouncedSearch],
    { execute: searching },
  );

  const formulae = useMemo(
    () => parseOutput(formulaRaw ?? "", "formula"),
    [formulaRaw],
  );

  const casks = useMemo(() => parseOutput(caskRaw ?? "", "cask"), [caskRaw]);

  return (
    <List
      isLoading={searching && (loadingFormula || loadingCask)}
      searchText={searchText}
      onSearchTextChange={setSearchText}
      searchBarPlaceholder="Search formulae and casks"
    >
      {!searching ? (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title="Type to search Homebrew"
        />
      ) : (
        <>
          <List.Section title="Formulae" subtitle={String(formulae.length)}>
            {formulae.map((pkg) => (
              <List.Item
                key={pkg.name}
                title={pkg.name}
                subtitle={pkg.desc}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      title="Open Formula Page"
                      url={`https://formulae.brew.sh/formula/${pkg.name}`}
                    />
                    <Action.CopyToClipboard
                      title="Copy Install Command"
                      content={`brew install ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd"], key: "." }}
                    />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>
          <List.Section title="Casks" subtitle={String(casks.length)}>
            {casks.map((pkg) => (
              <List.Item
                key={pkg.name}
                title={pkg.name}
                subtitle={pkg.desc}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      title="Open Cask Page"
                      url={`https://formulae.brew.sh/cask/${pkg.name}`}
                    />
                    <Action.CopyToClipboard
                      title="Copy Install Command"
                      content={`brew install --cask ${pkg.name}`}
                      shortcut={{ modifiers: ["cmd"], key: "." }}
                    />
                  </ActionPanel>
                }
              />
            ))}
          </List.Section>
        </>
      )}
    </List>
  );
}
