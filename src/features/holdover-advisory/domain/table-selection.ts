import { TYPE_IV_PRODUCT_CATALOG, findCatalogTable } from "../data/publication-catalog";
import type { LookupRequest } from "./types";
import type { ColumnKey } from "./types";

export interface TableSelection {
  tableNumber: string | null;
  missingInputs: string[];
  notes: string[];
}

export function selectTable(
  request: LookupRequest,
  columnKey: ColumnKey | null,
): TableSelection {
  const missingInputs: string[] = [];
  const notes: string[] = [];
  if (!request.fluid.fluidType) {
    missingInputs.push("Fluid type");
  }

  notes.push(
    "Standard FAA tables are used. Adjusted tables for flaps or slats deployed before treatment are outside this tool.",
  );

  if (!request.fluid.fluidType) {
    return { tableNumber: null, missingInputs, notes };
  }

  if (columnKey === "active_frost") {
    return {
      tableNumber: "1",
      missingInputs,
      notes,
    };
  }

  if (request.fluid.fluidType === "I") {
    if (!request.fluid.surfaceMaterial) {
      missingInputs.push("Predominantly aluminum or composite critical surfaces");
      return { tableNumber: null, missingInputs, notes };
    }
    if (request.fluid.surfaceMaterial === "aluminum") {
      return { tableNumber: "2", missingInputs, notes };
    }
    return { tableNumber: "3", missingInputs, notes };
  }

  if (request.fluid.productPositivelyIdentified === false) {
    notes.push(
      "The specific Type IV product was not positively identified. The generic Type IV table is selected.",
    );
    return { tableNumber: "20", missingInputs, notes };
  }

  if (request.fluid.productPositivelyIdentified !== true) {
    missingInputs.push("Whether the Type IV product is positively identified");
    return { tableNumber: null, missingInputs, notes };
  }

  const product = TYPE_IV_PRODUCT_CATALOG.find(
    (item) =>
      item.product.toLowerCase() === request.fluid.product.trim().toLowerCase() &&
      item.manufacturer.toLowerCase() === request.fluid.manufacturer.trim().toLowerCase(),
  );

  if (!product) {
    notes.push(
      "The entered Type IV product is not matched to a catalog table. Use generic Type IV only when the product cannot be positively identified. Otherwise the product table must be confirmed against the verified dataset.",
    );
    return { tableNumber: null, missingInputs: [...missingInputs, "Matched Type IV product table"], notes };
  }

  const tableNumber = product.tableNumber;
  if (!findCatalogTable(tableNumber)) {
    return { tableNumber: null, missingInputs: [...missingInputs, "Catalog table"], notes };
  }
  return { tableNumber, missingInputs, notes };
}
