import baseApi from './base_api';
import { apiPath } from './utils';

export type PermissionActions = {
    add: boolean;
    update: boolean;
    view: boolean;
    delete: boolean;
};

// A `const` object (not a TS `enum`) — enums have quirky JS emit and don't
// interop as cleanly with plain string values; this gives the same
// centralized-names + autocomplete benefit (`Resources.DESIGNATION`
// instead of a raw `'designation'` scattered at every call site) while
// staying a plain string under the hood, which is all `Permissions`
// (a `Record<string, PermissionActions>`) ever needs to index with.
export const Resources = {
    EMPLOYEE: 'employee',
    DESIGNATION: 'designation',
    ORGANIZATION: 'organization',
    SCHEDULE: 'schedule',
    BULK_SCHEDULE: 'bulkschedule',
    WORKLOCATION: 'worklocation',
    APPLICATION: 'application',
    WAGE: 'wage',
    FESTIVAL_WAGE: 'festivalwage',
    NIGHTSHIFT_WAGE: 'nightshiftwage',
    WEEKEND_WAGE: 'weekendwage',
    ABSENCE_TYPE: 'absencetype',
    ABSENCE_APPLICATION: 'absenceapplication',
    PERMISSION_LABEL: 'permissionlabel',
    PERMISSION_SUB_LABEL: 'permissionsublabel',
    SCHEDULE_TEMPLATE: 'scheduletemplate',
    SKILL: 'skill',
} as const;

export type Resource = (typeof Resources)[keyof typeof Resources];

// Resource keys (employee, designation, organization, schedule,
// worklocation, ...) are dynamic — the backend can add new permission
// categories without a frontend change, so this is a Record, not a fixed
// set of literal keys.
export type Permissions = Record<string, PermissionActions>;

export type IndividualPermissions = {
    is_owner: boolean;
    permissions: Permissions;
};

const PERMISSIONS_PATH = '/employee/permissions/';

export const permissionApi = {
    individualPermissions: async (): Promise<IndividualPermissions> => {
        const response = await baseApi.get<IndividualPermissions>(apiPath(`${PERMISSIONS_PATH}me/`));
        return response.data;
    },
};

// "What can this designation do" — distinct from `individualPermissions` above
// ("what can I, the logged-in employee, do"). Returned as a flat list of
// {code, name, sub_labels} per resource, each sub_label a single toggleable
// permission ({code, text, is_selected}), since this is meant to be rendered
// as an editable checkbox matrix.
// Shared shape for both the designation- and employee-level permission
// matrices below — confirmed identical payload/response on both endpoints,
// they only differ in URL (which resource's permissions are being read/set).
export type PermissionMatrixResponse = {
    results: PermissionLabel[];
    count: number;
};

export type PermissionSubLabel = {
    code: string;
    text?: string;
    is_selected: boolean;
}

export type PermissionLabel = {
    code: string;
    name?: string;
    sub_labels: PermissionSubLabel[];
}

export type PermissionMatrixPayload = {
    permissions: PermissionLabel[];
};

const designationPermissionsPath = (uuid: string) => `/employee/designations/${uuid}/permissions/`;

export const designationPermissionApi = {
    get: async (uuid: string): Promise<PermissionMatrixResponse> => {
        const response = await baseApi.get<PermissionMatrixResponse>(apiPath(designationPermissionsPath(uuid)));
        return response.data;
    },
    update: async (uuid: string, payload: PermissionMatrixPayload): Promise<string> => {
        const response = await baseApi.put<string>(apiPath(designationPermissionsPath(uuid)), payload);
        return response.data;
    },
};

const employeePermissionsPath = (uuid: string) => `/employee/${uuid}/permissions/`;

export const employeePermissionApi = {
    get: async (uuid: string): Promise<PermissionMatrixResponse> => {
        const response = await baseApi.get<PermissionMatrixResponse>(apiPath(employeePermissionsPath(uuid)));
        return response.data;
    },
    update: async (uuid: string, payload: PermissionMatrixPayload): Promise<string> => {
        const response = await baseApi.put<string>(apiPath(employeePermissionsPath(uuid)), payload);
        return response.data;
    },
};