import { useParams } from 'react-router-dom';
import { SKILL_LABEL, Skill } from '../engine/model';

export default function SkillPage() {
  const { skill } = useParams<{ skill: Skill }>();
  const label = skill ? SKILL_LABEL[skill] ?? skill : '';

  return (
    <div className="status">
      {label} recipe browser coming soon.
    </div>
  );
}
