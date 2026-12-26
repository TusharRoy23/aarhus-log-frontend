import baseApi from './base_api';
import { apiPath } from './utils';
import type { ShiftStatus } from '../../theme/status';
import { Designation } from './designation';
import { PaginatedResponse } from '../../constants/types';
import { Branch, Skill } from './organization';
import { create } from 'axios';

export type ScheduleEmployee = {
    uuid: string;
    first_name: string;
    last_name: string;
    email: string;
    employee_code: string;
    // designation: Designation;
};

export type WorkLocation = {
    uuid: string;
    name: string;
    client_name: string;
};

export type StartMethod = 'qr' | 'manual';

export type Schedule = {
    uuid: string;
    /** null means this is an open shift — no employee assigned yet, pickable by any employee later. */
    employee: ScheduleEmployee | null;
    /** null when no role was selected for this shift — optional on create/update. */
    role: Designation | null;
    work_location: WorkLocation | null;
    start_method: StartMethod;
    start_time: string;
    end_time: string;
    log_start_time?: string | null;
    log_end_time?: string | null;
    break_time: string;
    status: ShiftStatus;
    created_at: string;
    updated_at: string;
    wages: number;
    total_hours: number;
};

export type ScheduleListResponse = {
    results: Schedule[];
    count: number;
};

export type CreateSchedulePayload = {
    /** Omit to create an open shift — no employee assigned, pickable by any employee later. */
    employee_uuid?: string;
    role_uuid?: string;
    work_location_uuid?: string;
    start_time: string;
    end_time: string;
    break_time: string;
    is_scannable: boolean;
};

export type BulkScheduleItem = {
    employee_uuid: string;
    work_location_uuid?: string;
    start_time: string;
    end_time: string;
    break_time: string;
    is_scannable: boolean;
};

export enum BulkScheduleStatus {
    DRAFT = 'draft',
    PUBLISHED = 'published',
    OPEN = 'open'
}

export type CreateBulkSchedulePayload = {
    /** week_number from the matching WorkWeek, not a client-computed value. */
    week: number;
    schedules: BulkScheduleItem[];
    status: BulkScheduleStatus;
};

// The authoritative list of selectable weeks for Bulk Schedule — the server
// already excludes past weeks, so the client never needs to compute "today's
// week" or ISO week numbers itself for this feature.
export type WorkWeek = {
    week_number: number;
    week_year: number;
    /** 'YYYY-MM-DD' */
    start_date: string;
    /** 'YYYY-MM-DD' */
    end_date: string;
};

export type WorkWeekListResponse = {
    results: WorkWeek[];
    count: number;
};

export enum ScheduleTimeScope {
    UPCOMING = "upcoming",
    PREVIOUS = "previous"
}

export type ScheduleListParams = {
    /** 'YYYY-MM-DD' */
    from?: string;
    /** 'YYYY-MM-DD' */
    to?: string;
    schedule_type?: ScheduleType;
    time_scope?: ScheduleTimeScope;
};

export type StartSchedulePayload = {
    schedule_uuid?: string;
    qr_token?: string;
}

export type StopSchedulePayload = {
    qr_token?: string;
}

export type ActiveScheduleResponse = {
    uuid: string;
    employee: ScheduleEmployee;
    covering_for: ScheduleEmployee | null;
    schedule: Schedule | null;
    started_via: 'qr' | 'manual';
    start_time: string;
    end_time: string | null;
    expected_end_time: string | null;
    time_spent: number;
    break_time: string | null;
    remarks: string | null;
    created_at: string;
    updated_at: string;
}

export type ScheduleHistoryParams = {
    /** 'YYYY-MM-DD' */
    from?: string;
    /** 'YYYY-MM-DD' */
    to?: string;
};

export type AttendanceStatus = "incomplete" | "completed" | "in_progress";
export enum ScheduleStatus {
    DRAFT = "draft",
    OPEN = "open",
    PUBLISHED = "published",
    PENDING = "pending",
    IN_PROGRESS = "in_progress",
    CONFIRMED = "confirmed",
    DECLINED = "declined",
    COMPLETED = "completed",
    GIVEAWAY = "giveaway",
}

export type ScheduleHistory = {
    uuid: string;
    attendance_status: AttendanceStatus;
    schedule_status: ScheduleStatus | null;
    schedule_uuid: string | null;
    is_independent: boolean;
    start_time: string | null;
    end_time: string | null;
    break_time: string | null;
    employee_log_uuid: string | null;
    work_location: WorkLocation | null;
    covering_for: ScheduleEmployee | null;
}

export type ScheduleHistoryResponse = {
    results: ScheduleHistory[];
    count: number;
}

export type ScheduleDailyCost = {
    date: string;
    total_estimated_pay: number;
}

export type BulkSchedule = {
    uuid: string;
    week_number: number;
    week_year: number;
    total_hours: number;
    status: BulkScheduleStatus;
    schedules?: Schedule[];
    assigned_employee_count?: number;
}

export type ShiftPlanPayload = {
    start_time: string;
    end_time: string;
    employees: string[];
}

export type DayCostEstimatePayload = {
    date: string;
    shift: ShiftPlanPayload[];
}

export type DailyCost = {
    date: string;
    estimated_pay: number;
}

export type WeeklyCost = {
    week_number: number;
    total_estimated_pay: number;
    days: DailyCost[];
}

export const ScheduleTypes = {
    INDIVIDUAL: 'individual',
    GROUP: 'group',
    ALL: 'all',
}

export type ScheduleType = (typeof ScheduleTypes)[keyof typeof ScheduleTypes];

export type RuleViolationSeverity = "warning" | "blocking";

export interface RuleViolation {
    code: string;
    label: string;
    message: string;
    severity: RuleViolationSeverity;
}

export interface RuleViolationEmployee {
    uuid: string;
    first_name: string;
    last_name: string;
    employee_code: string;
}

export interface EmployeeRuleViolations {
    employee: RuleViolationEmployee;
    violations: RuleViolation[];
}

export type ScheduleRun = {
    uuid: string;
    status: string;
    started_at: string;
    finished_at: string;
    score: number;
    solver_gap: number;
    filled_count: number;
    unfilled_count: number;
    unfilled_schedule_uuids: string[];
    error_message: string | null;
    created_at: string;
}

export type SlotDesignation = {
    uuid: string;
    designation: Designation;
    count: number;
}

export type SlotSkill = {
    uuid: string;
    skill: Skill;
    is_required: boolean;
}

export type ScheduleTimeSlot = {
    uuid: string;
    start_time: string;
    end_time: string;
    min_workers: number;
    max_workers: number;
    slot_designations: SlotDesignation[];
    skills: SlotSkill[];
}

export type ScheduleTemplateSlot = {
    weekday: number;
    time_slots: ScheduleTimeSlot[];
}

export type ScheduleTemplate = {
    uuid: string;
    name: string;
    description: string;
    is_active: boolean;
    branch: Branch;
    slots: ScheduleTemplateSlot[];
}

export type ScheduleTemplateCreatePayload = {
    branch_uuid: string;
    name: string;
    description: string;
    is_active: boolean;
}

// weekday: 0 = Monday .. 6 = Sunday, same convention BulkShiftEntry.dayIndex
// already uses elsewhere in this codebase.
export type ScheduleTemplateSlotPayload = {
    weekday: number;
    start_time: string;
    end_time: string;
    min_workers: number;
    max_workers: number;
}

const SCHEDULES_PATH = '/employee/schedules/';
const BULK_SCHEDULES_PATH = '/employee/bulk-schedules/';
const AUTO_SCHEDULE_TEMPLATE_PATH = `/scheduling/templates/`;

export const scheduleApi = {
    list: async (params?: ScheduleListParams): Promise<ScheduleListResponse> => {
        const response = await baseApi.get<ScheduleListResponse>(apiPath(SCHEDULES_PATH), { params });
        return response.data;
    },
    create: async (payload: CreateSchedulePayload): Promise<Schedule> => {
        const response = await baseApi.post<Schedule>(apiPath(SCHEDULES_PATH), payload);
        return response.data;
    },
    get: async (uuid: string): Promise<Schedule> => {
        const response = await baseApi.get<Schedule>(apiPath(`${SCHEDULES_PATH}${uuid}/`));
        return response.data;
    },
    update: async (uuid: string, payload: CreateSchedulePayload): Promise<Schedule> => {
        const response = await baseApi.put<Schedule>(apiPath(`${SCHEDULES_PATH}${uuid}/`), payload);
        return response.data;
    },
    delete: async (uuid: string): Promise<void> => {
        await baseApi.delete(apiPath(`${SCHEDULES_PATH}${uuid}/`));
    },
    start: async (payload: StartSchedulePayload): Promise<ActiveScheduleResponse> => {
        const response = await baseApi.post(apiPath(`/employee/start-schedule/`), payload);
        return response.data;
    },
    stop: async (payload: StopSchedulePayload): Promise<ActiveScheduleResponse> => {
        const response = await baseApi.post(apiPath(`/employee/stop-schedule/`), payload);
        return response.data;
    },
    getActive: async (): Promise<ActiveScheduleResponse> => {
        const response = await baseApi.get(apiPath(`/employee/active-schedule/`));
        return response.data;
    },
    history: async (params?: ScheduleHistoryParams): Promise<ScheduleHistoryResponse> => {
        const response = await baseApi.get<ScheduleHistoryResponse>(apiPath(`/employee/schedule-history/`), { params });
        return response.data;
    },
    onGoingShift: async (): Promise<ScheduleListResponse> => {
        const response = await baseApi.get<ScheduleListResponse>(apiPath(`/employee/active-schedules/`));
        return response.data;
    },
    upComingShift: async (): Promise<Schedule> => {
        const response = await baseApi.get<Schedule>(apiPath(`/employee/upcoming-schedule/`));
        return response.data;
    },
    bulkScheduleCreate: async (week_number: number): Promise<BulkSchedule> => {
        const response = await baseApi.post(apiPath(`${BULK_SCHEDULES_PATH}`), { week_number });
        return response.data;
    },
    bulkList: async (): Promise<PaginatedResponse<BulkSchedule>> => {
        const response = await baseApi.get(apiPath(BULK_SCHEDULES_PATH));
        return response.data;
    },
    listWorkWeeks: async (type?: 'full' | 'upcoming'): Promise<WorkWeekListResponse> => {
        const response = await baseApi.get<WorkWeekListResponse>(apiPath(`/employee/work-weeks/`), { params: { type } });
        return response.data;
    },
    getBulkSchedule: async (week_number: number): Promise<BulkSchedule> => {
        const response = await baseApi.get(apiPath(`${BULK_SCHEDULES_PATH}${week_number}/`));
        return response.data;
    },
    getPublishedBulkSchedule: async (week_number: number): Promise<BulkSchedule> => {
        const response = await baseApi.get(apiPath(`${BULK_SCHEDULES_PATH}published/${week_number}/`));
        return response.data;
    },
    getDailyCosts: async (week_number: number): Promise<PaginatedResponse<ScheduleDailyCost>> => {
        const response = await baseApi.get<PaginatedResponse<ScheduleDailyCost>>(apiPath(`${BULK_SCHEDULES_PATH}${week_number}/daily-costs/`));
        return response.data;
    },
    estimateDailyCosts: async (dayCostEstimatePayload: DayCostEstimatePayload): Promise<ScheduleDailyCost> => {
        const response = await baseApi.post<ScheduleDailyCost>(apiPath(`/employee/day-cost-estimate/`), dayCostEstimatePayload);
        return response.data;
    },
    getWeeklyCosts: async (week_number: number): Promise<WeeklyCost> => {
        const response = await baseApi.get<WeeklyCost>(apiPath(`/employee/weekly-costs/${week_number}/`));
        return response.data;
    },
    createDraftSchedule: async (payload: CreateSchedulePayload, week_number: number): Promise<BulkSchedule> => {
        const response = await baseApi.post<BulkSchedule>(apiPath(`${BULK_SCHEDULES_PATH}${week_number}/draft/`), payload);
        return response.data;
    },
    updateDraftSchedule: async (payload: CreateSchedulePayload, bulkScheduleUuid: string, scheduleUuid: string): Promise<BulkSchedule> => {
        const response = await baseApi.put<BulkSchedule>(apiPath(`${BULK_SCHEDULES_PATH}${bulkScheduleUuid}/schedules/${scheduleUuid}/`), payload);
        return response.data;
    },
    deleteDraftSchedule: async (bulkScheduleUuid: string, scheduleUuid: string): Promise<BulkSchedule> => {
        const response = await baseApi.delete<BulkSchedule>(apiPath(`${BULK_SCHEDULES_PATH}${bulkScheduleUuid}/schedules/${scheduleUuid}/`));
        return response.data;
    },
    publishDraftSchedule: async (bulkScheduleUuid: string): Promise<BulkSchedule> => {
        const response = await baseApi.post<BulkSchedule>(apiPath(`${BULK_SCHEDULES_PATH}${bulkScheduleUuid}/publish/`));
        return response.data;
    },
    getPublishedSchedule: async (): Promise<PaginatedResponse<BulkSchedule>> => {
        const response = await baseApi.get<PaginatedResponse<BulkSchedule>>(apiPath(`${BULK_SCHEDULES_PATH}published/`));
        return response.data;
    },
    getViolatedRules: async (scheduleUuid: string): Promise<PaginatedResponse<EmployeeRuleViolations>> => {
        const response = await baseApi.get<PaginatedResponse<EmployeeRuleViolations>>(apiPath(`${BULK_SCHEDULES_PATH}${scheduleUuid}/rule-violations/`));
        return response.data;
    },
    getScheduleDetails: async (scheduleUuid: string): Promise<Schedule> => {
        const response = await baseApi.get<Schedule>(apiPath(`${SCHEDULES_PATH}${scheduleUuid}/detail/`));
        return response.data;
    },
    claimSchedule: async (scheduleUuid: string): Promise<Schedule> => {
        const response = await baseApi.post<Schedule>(apiPath(`${SCHEDULES_PATH}${scheduleUuid}/claim/`));
        return response.data;
    },
    giveAwaySchedule: async (scheduleUuid: string): Promise<Schedule> => {
        const response = await baseApi.post<Schedule>(apiPath(`${SCHEDULES_PATH}${scheduleUuid}/give-away/`));
        return response.data;
    },
    startAutoScheduler: async (bulk_schedule_uuid: string, template_uuid: string): Promise<ScheduleRun> => {
        const response = await baseApi.post<ScheduleRun>(apiPath(`${BULK_SCHEDULES_PATH}${bulk_schedule_uuid}/auto-generate/`), { template_uuid });
        return response.data;
    },
    getScheduleTemplates: async (): Promise<PaginatedResponse<ScheduleTemplate>> => {
        const response = await baseApi.get<PaginatedResponse<ScheduleTemplate>>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}`));
        return response.data;
    },
    createScheduleTemplate: async (payload: ScheduleTemplateCreatePayload): Promise<ScheduleTemplate> => {
        const response = await baseApi.post<ScheduleTemplate>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}`), payload);
        return response.data;
    },
    updateScheduleTemplate: async (uuid: string, payload: ScheduleTemplateCreatePayload): Promise<ScheduleTemplate> => {
        const response = await baseApi.put<ScheduleTemplate>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${uuid}/`), payload);
        return response.data;
    },
    deleteScheduleTemplate: async (uuid: string): Promise<void> => {
        await baseApi.delete(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${uuid}/`));
    },
    getScheduleTemplateSlotList: async (templateUuid: string): Promise<PaginatedResponse<ScheduleTemplateSlot>> => {
        const response = await baseApi.get<PaginatedResponse<ScheduleTemplateSlot>>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/`));
        return response.data;
    },
    createScheduleTemplateSlot: async (templateUuid: string, payload: ScheduleTemplateSlotPayload): Promise<PaginatedResponse<ScheduleTimeSlot>> => {
        const response = await baseApi.post<PaginatedResponse<ScheduleTimeSlot>>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/`), payload);
        return response.data;
    },
    updateScheduleTemplateSlot: async (templateUuid: string, slotUuid: string, payload: ScheduleTemplateSlotPayload): Promise<ScheduleTimeSlot> => {
        const response = await baseApi.put<ScheduleTimeSlot>(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/`), payload);
        return response.data;
    },
    deleteScheduleTemplateSlot: async (templateUuid: string, slotUuid: string): Promise<void> => {
        await baseApi.delete(apiPath(`${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/`));
    },
    saveDesignationToSlot: async (templateUuid: string, slotUuid: string, payload: { designation_uuid: string, count: number }, designationUuid?: string): Promise<SlotDesignation> => {
        let api = `${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/designations/`;
        let apiVerbose = baseApi.post<SlotDesignation>(apiPath(api), payload);

        if (designationUuid) {
            api += `${designationUuid}/`;
            apiVerbose = baseApi.put<SlotDesignation>(apiPath(api), payload);
        }
        const response = await apiVerbose;
        return response.data;
    },
    saveSkillToSlot: async (templateUuid: string, slotUuid: string, payload: { skill_uuid: string, is_required: boolean }, skillUuid?: string): Promise<SlotSkill> => {
        let api = `${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/skills/`;
        let apiVerbose = baseApi.post<SlotSkill>(apiPath(api), payload);

        if (skillUuid) {
            api += `${skillUuid}/`;
            apiVerbose = baseApi.put<SlotSkill>(apiPath(api), payload);
        }
        const response = await apiVerbose;
        return response.data;
    },
    deleteDesignationFromSlot: async (templateUuid: string, slotUuid: string, designationUuid: string): Promise<void> => {
        const api = `${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/designations/${designationUuid}/`;
        await baseApi.delete(apiPath(api));
    },
    deleteSkillFromSlot: async (templateUuid: string, slotUuid: string, skillUuid: string): Promise<void> => {
        const api = `${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/skills/${skillUuid}/`;
        await baseApi.delete(apiPath(api));
    },
    saveTemplateSlotRequirements: async (templateUuid: string, slotUuid: string, payload: {
        designations: { uuid: string, count: number }[],
        skills: { uuid: string, is_required: boolean }[],
    }) => {
        const api = `${AUTO_SCHEDULE_TEMPLATE_PATH}${templateUuid}/slots/${slotUuid}/requirements/`;
        const response = await baseApi.post(apiPath(api), payload);
        return response.data;
    }
};
