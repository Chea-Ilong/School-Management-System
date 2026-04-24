import { createCrudController } from './_crud.controller.js';
import { teacherModel } from '../models/teacher.model.js';

export const teacherController = createCrudController(teacherModel, { resourceName: 'Teacher', withListFilters: true });
