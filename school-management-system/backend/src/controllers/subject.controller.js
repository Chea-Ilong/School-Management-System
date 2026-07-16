import { createCrudController } from './_crud.controller.js';
import { subjectModel } from '../models/crudModels.js';

export const subjectController = createCrudController(subjectModel, { resourceName: 'Subject', withListFilters: true });
