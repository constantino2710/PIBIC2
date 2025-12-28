-- Criar enum para roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Criar enum para status de inspeção
CREATE TYPE public.inspection_status AS ENUM ('draft', 'processing', 'done', 'error');

-- Criar enum para severidade
CREATE TYPE public.severity_level AS ENUM ('leve', 'moderada', 'grave');

-- Criar enum para risco
CREATE TYPE public.risk_level AS ENUM ('baixo', 'medio', 'alto');

-- Criar enum para categorias de patologia
CREATE TYPE public.pathology_category AS ENUM ('corrosao', 'fissura', 'umidade', 'vegetacao', 'bolor');

-- Criar enum para unidades de custo
CREATE TYPE public.cost_unit AS ENUM ('m2', 'm', 'un', 'kg', 'l', 'h', 'dia', 'outro');

-- Tabela de perfis
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de roles (separada por segurança)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Função para verificar role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Tabela de projetos
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state_uf TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de inspeções
CREATE TABLE public.inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  inspection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  environment_type TEXT NOT NULL,
  weather_notes TEXT,
  general_notes TEXT,
  status inspection_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de fotos
CREATE TABLE public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id UUID NOT NULL REFERENCES public.inspections(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  width_px INTEGER,
  height_px INTEGER,
  taken_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de análises
CREATE TABLE public.analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_id UUID NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  model TEXT NOT NULL,
  prompt_version TEXT NOT NULL DEFAULT 'v1',
  raw_json JSONB,
  summary TEXT,
  severity_overall severity_level,
  risk_overall risk_level,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de achados
CREATE TABLE public.findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  category pathology_category NOT NULL,
  subtype TEXT,
  confidence NUMERIC(5,4) CHECK (confidence >= 0 AND confidence <= 1),
  severity severity_level NOT NULL,
  risk risk_level NOT NULL,
  evidences TEXT[],
  probable_causes TEXT[],
  field_validations TEXT[],
  bbox JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de planos de reparo
CREATE TABLE public.repair_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  category_related pathology_category NOT NULL,
  objective TEXT NOT NULL,
  steps TEXT[],
  materials TEXT[],
  equipment TEXT[],
  execution_risks TEXT[],
  when_to_call_pro TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de itens de custo (admin)
CREATE TABLE public.cost_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  unit cost_unit NOT NULL,
  unit_price_brl NUMERIC(12,2) NOT NULL,
  state_uf TEXT,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de orçamentos
CREATE TABLE public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'BRL',
  assumptions TEXT[],
  total NUMERIC(14,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabela de itens do orçamento
CREATE TABLE public.budget_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  cost_item_code TEXT,
  description TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity_estimated NUMERIC(12,4) NOT NULL,
  quantity_confidence NUMERIC(5,4),
  unit_price_brl NUMERIC(12,2),
  subtotal_brl NUMERIC(14,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers para updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_inspections_updated_at
  BEFORE UPDATE ON public.inspections
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_cost_items_updated_at
  BEFORE UPDATE ON public.cost_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Função para criar perfil automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', NEW.email));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Trigger para criar perfil ao cadastrar
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;

-- Políticas para profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Políticas para user_roles (somente leitura para o próprio usuário)
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- Políticas para projects
CREATE POLICY "Users can view own projects"
  ON public.projects FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can create own projects"
  ON public.projects FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update own projects"
  ON public.projects FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete own projects"
  ON public.projects FOR DELETE
  USING (auth.uid() = owner_id);

-- Políticas para inspections (via projects)
CREATE POLICY "Users can view own inspections"
  ON public.inspections FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = inspections.project_id
      AND projects.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create inspections in own projects"
  ON public.inspections FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = inspections.project_id
      AND projects.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own inspections"
  ON public.inspections FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = inspections.project_id
      AND projects.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own inspections"
  ON public.inspections FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = inspections.project_id
      AND projects.owner_id = auth.uid()
    )
  );

-- Políticas para photos (via inspections -> projects)
CREATE POLICY "Users can view own photos"
  ON public.photos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.inspections i
      JOIN public.projects p ON p.id = i.project_id
      WHERE i.id = photos.inspection_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create photos in own inspections"
  ON public.photos FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.inspections i
      JOIN public.projects p ON p.id = i.project_id
      WHERE i.id = photos.inspection_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own photos"
  ON public.photos FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.inspections i
      JOIN public.projects p ON p.id = i.project_id
      WHERE i.id = photos.inspection_id
      AND p.owner_id = auth.uid()
    )
  );

-- Políticas para analyses (via photos -> inspections -> projects)
CREATE POLICY "Users can view own analyses"
  ON public.analyses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.photos ph
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE ph.id = analyses.photo_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create analyses for own photos"
  ON public.analyses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.photos ph
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE ph.id = analyses.photo_id
      AND p.owner_id = auth.uid()
    )
  );

-- Políticas para findings (via analyses)
CREATE POLICY "Users can view own findings"
  ON public.findings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = findings.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create findings for own analyses"
  ON public.findings FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = findings.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

-- Políticas para repair_plans (via analyses)
CREATE POLICY "Users can view own repair plans"
  ON public.repair_plans FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = repair_plans.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create repair plans for own analyses"
  ON public.repair_plans FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = repair_plans.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

-- Políticas para cost_items (leitura pública, escrita só admin)
CREATE POLICY "Anyone authenticated can view cost items"
  ON public.cost_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage cost items"
  ON public.cost_items FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Políticas para budgets (via analyses)
CREATE POLICY "Users can view own budgets"
  ON public.budgets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = budgets.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create budgets for own analyses"
  ON public.budgets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = budgets.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own budgets"
  ON public.budgets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.analyses a
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE a.id = budgets.analysis_id
      AND p.owner_id = auth.uid()
    )
  );

-- Políticas para budget_items (via budgets)
CREATE POLICY "Users can view own budget items"
  ON public.budget_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.budgets b
      JOIN public.analyses a ON a.id = b.analysis_id
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE b.id = budget_items.budget_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can create budget items for own budgets"
  ON public.budget_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.budgets b
      JOIN public.analyses a ON a.id = b.analysis_id
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE b.id = budget_items.budget_id
      AND p.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own budget items"
  ON public.budget_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.budgets b
      JOIN public.analyses a ON a.id = b.analysis_id
      JOIN public.photos ph ON ph.id = a.photo_id
      JOIN public.inspections i ON i.id = ph.inspection_id
      JOIN public.projects p ON p.id = i.project_id
      WHERE b.id = budget_items.budget_id
      AND p.owner_id = auth.uid()
    )
  );

-- Criar bucket para fotos
INSERT INTO storage.buckets (id, name, public)
VALUES ('photos', 'photos', true);

-- Políticas de storage para fotos
CREATE POLICY "Authenticated users can upload photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'photos');

CREATE POLICY "Anyone can view photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'photos');

CREATE POLICY "Users can delete own photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'photos' AND auth.uid()::text = (storage.foldername(name))[1]);