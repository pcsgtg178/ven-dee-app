"use server";

import { createClient } from "../../lib/supabase/server";
import { Medications, MedicationCategory, ActionResult, resolveMedicationCategory } from "../../types/vendee";

const isMissingCategoryColumn = (err: { message?: string } | null) =>
  Boolean(err?.message && /category/i.test(err.message));

const isNumericOnlyLabel = (v?: string) => {
  const t = String(v ?? "").trim();
  return t !== "" && /^[0-9.,]+$/.test(t);
};

async function findDuplicateName(
  supabase: Awaited<ReturnType<typeof createClient>>,
  name: string,
  excludeId?: string
): Promise<{ name: string; isArchived: boolean } | null> {
  const { data } = await supabase.from("medications").select("id, name, is_archived").ilike("name", name.trim());
  const hit = (data || []).find(
    (r: any) => r.id !== excludeId && String(r.name).trim().toLowerCase() === name.trim().toLowerCase()
  );
  return hit ? { name: hit.name, isArchived: Boolean(hit.is_archived) } : null;
}

function mapRowToMedication(row: any): Medications {
  return {
    id: row.id,
    name: row.name,
    category: resolveMedicationCategory(row.name, row.category),
    size: row.size || undefined,
    unit: row.unit || "ยูนิต",
    price: row.price !== null && row.price !== undefined ? String(row.price) : undefined,
    packSize: row.pack_size !== undefined && row.pack_size !== null ? Number(row.pack_size) : undefined,
    packUnit: row.pack_unit || "ขวด",
    refCostPerPackSatang:
      row.ref_cost_per_pack_satang !== undefined && row.ref_cost_per_pack_satang !== null
        ? Number(row.ref_cost_per_pack_satang)
        : undefined,
    stockOnHand:
      row.stock_on_hand !== undefined && row.stock_on_hand !== null
        ? Number(row.stock_on_hand)
        : 0,
    reorderPointPacks:
      row.reorder_point_packs !== undefined && row.reorder_point_packs !== null
        ? Number(row.reorder_point_packs)
        : 1,
    isArchived: Boolean(row.is_archived),
    description: row.description || undefined,
    note: row.description || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetch all medications from Supabase
 */
export async function getMedicationsAction(): Promise<ActionResult<Medications[]>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("medications")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("[medicationActions] Fetch medications DB error:", error);
      return {
        success: false,
        error: { code: "DATABASE_ERROR", message: error.message },
      };
    }

    const list = (data || []).map(mapRowToMedication);
    return { success: true, data: list };
  } catch (err: any) {
    console.error("[medicationActions] Fetch medications server error:", err);
    return {
      success: false,
      error: { code: "SERVER_ERROR", message: err.message || "Failed to fetch medications" },
    };
  }
}

/**
 * Create a new medication record in Supabase
 */
export async function createMedicationAction(data: {
  name: string;
  category?: MedicationCategory;
  size?: string;
  unit?: string;
  price?: string | number;
  packSize?: number;
  packUnit?: string;
  refCostPerPackSatang?: number;
  isArchived?: boolean;
  description?: string;
}): Promise<ActionResult<Medications>> {
  try {
    const supabase = await createClient();

    if (isNumericOnlyLabel(data.unit) || isNumericOnlyLabel(data.packUnit)) {
      return {
        success: false,
        error: { code: "INVALID_UNIT_LABEL", message: "หน่วยนับต้องเป็นข้อความ เช่น ขวด, เข็ม (ห้ามเป็นตัวเลขล้วน)" },
      };
    }
    const dup = await findDuplicateName(supabase, data.name);
    if (dup && !dup.isArchived) {
      return {
        success: false,
        error: { code: "DUPLICATE_MEDICATION_NAME", message: "มีตัวยาชื่อนี้อยู่ในคลังแล้ว กรุณาแก้ไขจากรายการเดิมแทนการสร้างใหม่" },
      };
    }
    if (dup && dup.isArchived) {
      return {
        success: false,
        error: { code: "DUPLICATE_MEDICATION_NAME", message: "มีตัวยาชื่อนี้ในรายการเก็บถาวรอยู่แล้ว กรุณานำกลับมาใช้งานจากตัวกรอง \"เก็บถาวร\"" },
      };
    }

    const priceNum = data.price !== undefined && data.price !== "" ? Number(data.price) : 0;
    const parsedPackSize =
      data.packSize !== undefined && data.packSize > 0
        ? data.packSize
        : parseFloat(data.size || "1") || 1;

    const insertPayload: Record<string, any> = {
      name: data.name.trim(),
      category: resolveMedicationCategory(data.name, data.category),
      size: data.size?.trim() || String(parsedPackSize),
      unit: data.unit?.trim() || "ยูนิต",
      price: priceNum,
      pack_size: parsedPackSize,
      pack_unit: data.packUnit?.trim() || "ขวด",
      ref_cost_per_pack_satang: data.refCostPerPackSatang || 0,
      is_archived: Boolean(data.isArchived),
      description: data.description?.trim() || null,
    };

    let { data: created, error } = await supabase
      .from("medications")
      .insert(insertPayload)
      .select()
      .single();

    // Fallback: migration columns not applied yet → retry with basic columns
    if (error && /(pack_size|ref_cost|is_archived|category)/i.test(error.message || "")) {
      const legacyPayload = { ...insertPayload };
      delete legacyPayload.pack_size;
      delete legacyPayload.pack_unit;
      delete legacyPayload.ref_cost_per_pack_satang;
      delete legacyPayload.is_archived;
      if (isMissingCategoryColumn(error)) {
        delete legacyPayload.category;
      }
      ({ data: created, error } = await supabase
        .from("medications")
        .insert(legacyPayload)
        .select()
        .single());
    }

    if (error) {
      console.error("[medicationActions] Insert medication DB error:", error);
      return {
        success: false,
        error: { code: "DATABASE_ERROR", message: error.message },
      };
    }

    return {
      success: true,
      data: mapRowToMedication(created),
      message: `เพิ่มข้อมูลยา "${data.name}" เรียบร้อยแล้ว`,
    };
  } catch (err: any) {
    console.error("[medicationActions] Create medication server error:", err);
    return {
      success: false,
      error: { code: "SERVER_ERROR", message: err.message || "Failed to create medication" },
    };
  }
}

/**
 * Update an existing medication record in Supabase
 */
export async function updateMedicationAction(
  id: string,
  data: {
    name?: string;
    category?: MedicationCategory;
    size?: string;
    unit?: string;
    price?: string | number;
    packSize?: number;
    packUnit?: string;
    refCostPerPackSatang?: number;
    reorderPointPacks?: number;
    isArchived?: boolean;
    description?: string;
  }
): Promise<ActionResult<Medications>> {
  try {
    const supabase = await createClient();

    if (isNumericOnlyLabel(data.unit) || isNumericOnlyLabel(data.packUnit)) {
      return {
        success: false,
        error: { code: "INVALID_UNIT_LABEL", message: "หน่วยนับต้องเป็นข้อความ เช่น ขวด, เข็ม (ห้ามเป็นตัวเลขล้วน)" },
      };
    }
    if (data.name !== undefined && data.isArchived !== true) {
      const dup = await findDuplicateName(supabase, data.name, id);
      if (dup && !dup.isArchived) {
        return {
          success: false,
          error: { code: "DUPLICATE_MEDICATION_NAME", message: "มีตัวยาชื่อนี้อยู่ในคลังแล้ว กรุณาแก้ไขจากรายการเดิมแทนการสร้างใหม่" },
        };
      }
    }

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (data.name !== undefined) updatePayload.name = data.name.trim();
    if (data.category !== undefined) updatePayload.category = resolveMedicationCategory(data.name, data.category);
    if (data.size !== undefined) updatePayload.size = data.size.trim() || null;
    if (data.unit !== undefined) updatePayload.unit = data.unit.trim() || "ยูนิต";
    if (data.packSize !== undefined) updatePayload.pack_size = data.packSize;
    if (data.packUnit !== undefined) updatePayload.pack_unit = data.packUnit.trim() || "ขวด";
    if (data.refCostPerPackSatang !== undefined) updatePayload.ref_cost_per_pack_satang = data.refCostPerPackSatang;
    if (data.refCostPerPackSatang !== undefined) updatePayload.ref_cost_per_pack_satang = Number(data.refCostPerPackSatang) || 0;
    if (data.reorderPointPacks !== undefined) updatePayload.reorder_point_packs = Math.max(0, Number(data.reorderPointPacks) || 0);
    if (data.isArchived !== undefined) updatePayload.is_archived = Boolean(data.isArchived);
    if (data.description !== undefined) updatePayload.description = data.description.trim() || null;

    if (data.price !== undefined && data.price !== "") {
      const priceNum = Number(data.price);
      updatePayload.price = priceNum;
    }

    let { data: updated, error } = await supabase
      .from("medications")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error && /(pack_size|ref_cost|is_archived|category)/i.test(error.message || "")) {
      const legacyPayload = { ...updatePayload };
      delete legacyPayload.pack_size;
      delete legacyPayload.pack_unit;
      delete legacyPayload.ref_cost_per_pack_satang;
      delete legacyPayload.is_archived;
      if (isMissingCategoryColumn(error)) {
        delete legacyPayload.category;
      }
      ({ data: updated, error } = await supabase
        .from("medications")
        .update(legacyPayload)
        .eq("id", id)
        .select()
        .single());
    }

    if (error) {
      console.error("[medicationActions] Update medication DB error:", error);
      return {
        success: false,
        error: { code: "DATABASE_ERROR", message: error.message },
      };
    }

    return {
      success: true,
      data: mapRowToMedication(updated),
      message: `อัปเดตข้อมูลยาเรียบร้อยแล้ว`,
    };
  } catch (err: any) {
    return {
      success: false,
      error: { code: "SERVER_ERROR", message: err.message || "Failed to update medication" },
    };
  }
}

/**
 * Archive or unarchive a medication record
 */
export async function archiveMedicationAction(
  id: string,
  isArchived = true
): Promise<ActionResult<Medications>> {
  return updateMedicationAction(id, { isArchived });
}

/**
 * Delete a medication record from Supabase (only allowed if no stock movements exist)
 */
export async function deleteMedicationAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = await createClient();
    const { count, error: countErr } = await supabase
      .from("stock_movements")
      .select("id", { count: "exact", head: true })
      .eq("medication_id", id);

    if (!countErr && (count ?? 0) > 0) {
      return {
        success: false,
        error: {
          code: "MEDICATION_HAS_MOVEMENTS",
          message: "ไม่สามารถลบรายการยาที่มีประวัติเคลื่อนไหวสต็อกได้ กรุณาใช้การเก็บถาวร (Archive) แทน",
        },
      };
    }

    const { error } = await supabase.from("medications").delete().eq("id", id);

    if (error) {
      if (error.code === "23503") {
        return {
          success: false,
          error: {
            code: "MEDICATION_HAS_MOVEMENTS",
            message: "ไม่สามารถลบรายการยาที่มีประวัติเคลื่อนไหวสต็อกได้ กรุณาใช้การเก็บถาวร (Archive) แทน",
          },
        };
      }
      return {
        success: false,
        error: { code: "DATABASE_ERROR", message: error.message },
      };
    }

    return {
      success: true,
      data: { id },
      message: "ลบข้อมูลยาเรียบร้อยแล้ว",
    };
  } catch (err: any) {
    return {
      success: false,
      error: { code: "SERVER_ERROR", message: err.message || "Failed to delete medication" },
    };
  }
}
