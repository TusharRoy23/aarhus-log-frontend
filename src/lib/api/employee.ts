import { create } from 'axios';
import { PaginatedResponse } from '../../constants/types';
import baseApi from './base_api';
import { Designation } from './designation';
import { AbsenceType, Skill } from './organization';
import { apiPath } from './utils';
import { Schedule } from './schedule';

export type Employee = {
    uuid: string;
    first_name: string;
    last_name: string;
    email: string;
    employee_code: string;
    is_active: boolean;
    is_invited: boolean;
    designation: Designation;
    start_date: string;
    end_date: string | null;
    created_at: string;
    updated_at: string;
};

export type CreateEmployeePayload = {
    email: string;
    first_name: string;
    last_name: string;
    designation_uuid: string;
    start_date: string;
    end_date?: string;
};

export type UpdateEmployeePayload = CreateEmployeePayload & {
    is_active: boolean;
};

export type Wage = {
    uuid: string;
    employee: Employee;
    hourly_rate: number;
    effective_date: string;
    created_at: string;
    updated_at: string;
}

export type CreateWagePayload = {
    hourly_rate: number;
    effective_date: string;
};

export enum ApplicationStatus {
    Pending = 'pending',
    Approved = 'approved',
    Declined = 'declined',
}

export type IndividualAbsenceApplication = {
    uuid: string;
    absence_type: AbsenceType;
    start_time: string;
    end_time: string;
    note: string | null;
    status: ApplicationStatus;
    created_at: string;
    updated_at: string;
}

export type CreateAbsenceApplicationPayload = {
    absence_type_uuid: string;
    start_time: string;
    end_time: string;
    note?: string;
}

export type DayNote = {
    uuid: string;
    date: string;
    author: Employee;
    text: string;
    created_at: string;
    updated_at: string;
}

export type CreateDayNotePayload = {
    date: string;
    text: string;
}

export type EmployeeSkill = {
    uuid: string;
    skill: Skill;
}

const EMPLOYEES_PATH = '/employee/';
const ABSENCE_PATH = 'employee/absence-applications/';

export const employeeApi = {
    list: async (): Promise<PaginatedResponse<Employee>> => {
        const response = await baseApi.get<PaginatedResponse<Employee>>(apiPath(EMPLOYEES_PATH));
        return response.data;
    },
    create: async (payload: CreateEmployeePayload): Promise<Employee> => {
        const response = await baseApi.post<Employee>(apiPath(EMPLOYEES_PATH), payload);
        return response.data;
    },
    update: async (uuid: string, payload: UpdateEmployeePayload): Promise<Employee> => {
        const response = await baseApi.put<Employee>(apiPath(`${EMPLOYEES_PATH}${uuid}/`), payload);
        return response.data;
    },
    invite: async (email: string): Promise<{ message: string }> => {
        const response = await baseApi.post(apiPath(`${EMPLOYEES_PATH}invite/`), { email });
        return response.data;
    },
    wagesList: async (uuid: string): Promise<PaginatedResponse<Wage>> => {
        const response = await baseApi.get<PaginatedResponse<Wage>>(apiPath(`${EMPLOYEES_PATH}${uuid}/wages/`));
        return response.data;
    },
    createWage: async (uuid: string, payload: CreateWagePayload): Promise<Wage> => {
        const response = await baseApi.post<Wage>(apiPath(`${EMPLOYEES_PATH}${uuid}/wages/`), payload);
        return response.data;
    },
    getIndividualAbsenceApplications: async (): Promise<PaginatedResponse<IndividualAbsenceApplication>> => {
        const response = await baseApi.get<PaginatedResponse<IndividualAbsenceApplication>>(apiPath(`${ABSENCE_PATH}`));
        return response.data;
    },
    applyForAbsenceApplication: async (payload: CreateAbsenceApplicationPayload): Promise<PaginatedResponse<IndividualAbsenceApplication>> => {
        const response = await baseApi.post<PaginatedResponse<IndividualAbsenceApplication>>(apiPath(`${ABSENCE_PATH}`), payload);
        return response.data;
    },
    updateAbsenceApplication: async (uuid: string, payload: CreateAbsenceApplicationPayload): Promise<IndividualAbsenceApplication> => {
        const response = await baseApi.put<IndividualAbsenceApplication>(apiPath(`${ABSENCE_PATH}${uuid}/`), payload);
        return response.data;
    },
    deleteAbsenceApplication: async (uuid: string): Promise<void> => {
        await baseApi.delete(apiPath(`${ABSENCE_PATH}${uuid}/`));
    },
    getScheduleEmployeeOfTheDay: async (date: string): Promise<PaginatedResponse<Employee>> => {
        const response = await baseApi.get<PaginatedResponse<Employee>>(apiPath(`${EMPLOYEES_PATH}scheduled-employees/`), { params: { date } });
        return response.data;
    },
    getDayNotes: async (date?: string, scheduleUuid?: string) => {
        const response = await baseApi.get<PaginatedResponse<DayNote>>(apiPath(`${EMPLOYEES_PATH}day-notes/`), { params: { date, scheduleUuid } });
        return response.data;
    },
    submitDayNote: async (payload: CreateDayNotePayload): Promise<DayNote> => {
        const response = await baseApi.post<DayNote>(apiPath(`${EMPLOYEES_PATH}day-notes/`), payload);
        return response.data;
    },
    getSkillsForEmployee: async (uuid: string): Promise<PaginatedResponse<EmployeeSkill>> => {
        const response = await baseApi.get<PaginatedResponse<EmployeeSkill>>(apiPath(`${EMPLOYEES_PATH}${uuid}/skills/`));
        return response.data;
    },
    saveSkillsForEmployee: async (uuid: string, payload: { skill_uuid: string }, empSkillUuid: string): Promise<EmployeeSkill> => {
        if (empSkillUuid) {
            const response = await baseApi.put<EmployeeSkill>(apiPath(`${EMPLOYEES_PATH}${uuid}/skills/${empSkillUuid}/`), payload);
            return response.data;
        }
        const response = await baseApi.post<EmployeeSkill>(apiPath(`${EMPLOYEES_PATH}${uuid}/skills/`), payload);
        return response.data;
    },
    deleteSkillsForEmployee: async (uuid: string, empSkillUuid: string): Promise<void> => {
        await baseApi.delete(apiPath(`${EMPLOYEES_PATH}${uuid}/skills/${empSkillUuid}/`));
    }
};
