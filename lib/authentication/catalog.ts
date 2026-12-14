import { api } from "./api";

export type Option = {id: string, name: string}

export async function getFields(): Promise<Option[]> {
    const res = await api.get<Option[]>("/catalog/fields");
    return res.data;
}

export async function getCourses(fieldId: string): Promise<Option[]> {
    const res = await api.get<Option[]>(`/catalog/fields/${fieldId}/courses`);
    return res.data;
}

export async function getActivityAreas(): Promise<Option[]> {
    const res = await api.get<Option[]>("/catalog/activity-area");
    return res.data;
}