import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('student_parents');

export const studentParentModel = {
  ...base,
  async getByParentId(parentId) {
    return base.getAll({ parent_id: parentId });
  },
  async getStudentsByParentId(parentId) {
    const { data, error } = await supabaseAdmin
      .from('student_parents')
      .select('relationship_type, students(*)')
      .eq('parent_id', parentId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    // Flatten result
    return (data || []).map(row => ({
      ...row.students,
      relationship_type: row.relationship_type
    }));
  },
  
  async removeByCompositeKey(parentId, studentId) {
    const { error } = await supabaseAdmin
      .from('student_parents')
      .delete()
      .match({ parent_id: parentId, student_id: studentId });
    if (error) throw error;
  }
};
