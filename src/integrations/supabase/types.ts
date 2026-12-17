export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      accessories: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          id: string
          name: string
          price: number
          status: string | null
          stock_quantity: number | null
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category: string
          created_at?: string
          id?: string
          name: string
          price: number
          status?: string | null
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
          status?: string | null
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      accessory_compatibility: {
        Row: {
          accessory_id: string | null
          compatibility_type: string | null
          created_at: string
          id: string
          model_id: string | null
        }
        Insert: {
          accessory_id?: string | null
          compatibility_type?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
        }
        Update: {
          accessory_id?: string | null
          compatibility_type?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accessory_compatibility_accessory_id_fkey"
            columns: ["accessory_id"]
            isOneToOne: false
            referencedRelation: "accessories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accessory_compatibility_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "accessory_compatibility_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_task_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          task_id: string | null
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          task_id?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          task_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "admin_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_tasks: {
        Row: {
          assigned_role_type: string
          assigned_to_user_id: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          module_key: string | null
          priority: string | null
          status: string | null
          target_store_id: string | null
          target_user_id: string | null
          title: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          assigned_role_type: string
          assigned_to_user_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          module_key?: string | null
          priority?: string | null
          status?: string | null
          target_store_id?: string | null
          target_user_id?: string | null
          title: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          assigned_role_type?: string
          assigned_to_user_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          module_key?: string | null
          priority?: string | null
          status?: string | null
          target_store_id?: string | null
          target_user_id?: string | null
          title?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_tasks_target_store_id_fkey"
            columns: ["target_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          created_at: string | null
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      article_products: {
        Row: {
          article_id: string
          created_at: string | null
          id: string
          product_id: string
        }
        Insert: {
          article_id: string
          created_at?: string | null
          id?: string
          product_id: string
        }
        Update: {
          article_id?: string
          created_at?: string | null
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_products_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author: string
          category: Database["public"]["Enums"]["article_category"]
          category_label: string | null
          content: string | null
          created_at: string
          excerpt: string | null
          featured: boolean | null
          id: string
          image: string | null
          meta_description: string | null
          meta_title: string | null
          og_image: string | null
          published: boolean | null
          read_time: string | null
          slug: string
          source_site: string | null
          source_url: string | null
          title: string
          updated_at: string
          views: number | null
        }
        Insert: {
          author?: string
          category?: Database["public"]["Enums"]["article_category"]
          category_label?: string | null
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean | null
          id?: string
          image?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          published?: boolean | null
          read_time?: string | null
          slug: string
          source_site?: string | null
          source_url?: string | null
          title: string
          updated_at?: string
          views?: number | null
        }
        Update: {
          author?: string
          category?: Database["public"]["Enums"]["article_category"]
          category_label?: string | null
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean | null
          id?: string
          image?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          published?: boolean | null
          read_time?: string | null
          slug?: string
          source_site?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string
          views?: number | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string | null
          action_key: string | null
          actor_id: string | null
          actor_role: string | null
          actor_store_role: string | null
          actor_top_role: string | null
          actor_user_id: string | null
          created_at: string
          id: string
          ip_address: string | null
          module: string | null
          module_key: string | null
          new_data: Json | null
          old_data: Json | null
          store_id: string | null
          target_id: string | null
          target_table: string | null
          user_agent: string | null
        }
        Insert: {
          action?: string | null
          action_key?: string | null
          actor_id?: string | null
          actor_role?: string | null
          actor_store_role?: string | null
          actor_top_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          module?: string | null
          module_key?: string | null
          new_data?: Json | null
          old_data?: Json | null
          store_id?: string | null
          target_id?: string | null
          target_table?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string | null
          action_key?: string | null
          actor_id?: string | null
          actor_role?: string | null
          actor_store_role?: string | null
          actor_top_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          module?: string | null
          module_key?: string | null
          new_data?: Json | null
          old_data?: Json | null
          store_id?: string | null
          target_id?: string | null
          target_table?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_pages: {
        Row: {
          content: string | null
          created_at: string
          id: string
          meta_description: string | null
          model_id: string | null
          page_type: string
          slug: string
          status: string | null
          title: string
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          meta_description?: string | null
          model_id?: string | null
          page_type: string
          slug: string
          status?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          meta_description?: string | null
          model_id?: string | null
          page_type?: string
          slug?: string
          status?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_pages_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "auto_pages_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_search_pages: {
        Row: {
          content: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          meta_description: string | null
          slug: string
          status: string
          template_key: string
          title: string | null
          updated_at: string
        }
        Insert: {
          content?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          meta_description?: string | null
          slug: string
          status?: string
          template_key: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          content?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          meta_description?: string | null
          slug?: string
          status?: string
          template_key?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          country: string | null
          created_at: string
          faq: Json | null
          founded_year: number | null
          id: string
          is_active: boolean
          logo: string | null
          logo_url: string | null
          name: string
          overview_text: string | null
          series_descriptions: Json | null
          service_centers: Json | null
          slug: string
          sort_order: number
          status: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          faq?: Json | null
          founded_year?: number | null
          id?: string
          is_active?: boolean
          logo?: string | null
          logo_url?: string | null
          name: string
          overview_text?: string | null
          series_descriptions?: Json | null
          service_centers?: Json | null
          slug: string
          sort_order?: number
          status?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          faq?: Json | null
          founded_year?: number | null
          id?: string
          is_active?: boolean
          logo?: string | null
          logo_url?: string | null
          name?: string
          overview_text?: string | null
          series_descriptions?: Json | null
          service_centers?: Json | null
          slug?: string
          sort_order?: number
          status?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      cache_invalidations: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: string
          id: string
        }
        Insert: {
          created_at?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          cart_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          quantity: number | null
        }
        Insert: {
          cart_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity?: number | null
        }
        Update: {
          cart_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          created_at: string | null
          id: string
          session_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          session_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          session_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      catalog_products: {
        Row: {
          admin_pinned: boolean | null
          brand_id: string | null
          click_count: number | null
          created_at: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_price_list_item: boolean | null
          model_id: string | null
          name: string
          popularity_score: number | null
          price_npr: number | null
          price_text: string | null
          release_year: number | null
          search_count: number | null
          slug: string
          source_site: string | null
          source_url: string | null
          specs_json: Json | null
          updated_at: string | null
          variant_id: string | null
          verified: boolean | null
          official_price: number | null
          market_price: number | null
        }
        Insert: {
          admin_pinned?: boolean | null
          brand_id?: string | null
          click_count?: number | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_price_list_item?: boolean | null
          model_id?: string | null
          name: string
          popularity_score?: number | null
          price_npr?: number | null
          price_text?: string | null
          release_year?: number | null
          search_count?: number | null
          slug: string
          source_site?: string | null
          source_url?: string | null
          specs_json?: Json | null
          updated_at?: string | null
          variant_id?: string | null
          verified?: boolean | null
          official_price?: number | null
          market_price?: number | null
        }
        Update: {
          admin_pinned?: boolean | null
          brand_id?: string | null
          click_count?: number | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_price_list_item?: boolean | null
          model_id?: string | null
          name?: string
          popularity_score?: number | null
          price_npr?: number | null
          price_text?: string | null
          release_year?: number | null
          search_count?: number | null
          slug?: string
          source_site?: string | null
          source_url?: string | null
          specs_json?: Json | null
          updated_at?: string | null
          variant_id?: string | null
          verified?: boolean | null
          official_price?: number | null
          market_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "catalog_products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["brand_id"]
          },
          {
            foreignKeyName: "catalog_products_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalog_products_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "device_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_customers: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          email: string | null
          first_seen_at: string | null
          id: string
          last_seen_at: string | null
          metadata: Json | null
          name: string | null
          phone: string | null
          source: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          email?: string | null
          first_seen_at?: string | null
          id?: string
          last_seen_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string | null
          email?: string | null
          first_seen_at?: string | null
          id?: string
          last_seen_at?: string | null
          metadata?: Json | null
          name?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      chatbot_config: {
        Row: {
          allow_anonymous: boolean | null
          auto_create_customer: boolean | null
          business_info: Json | null
          fallback_message: string | null
          id: string
          is_active: boolean | null
          require_contact: boolean | null
          show_store_contacts: boolean | null
          sources_enabled: Json | null
          support_name: string | null
          training_prompt: string | null
          updated_at: string | null
          welcome_message: string | null
        }
        Insert: {
          allow_anonymous?: boolean | null
          auto_create_customer?: boolean | null
          business_info?: Json | null
          fallback_message?: string | null
          id?: string
          is_active?: boolean | null
          require_contact?: boolean | null
          show_store_contacts?: boolean | null
          sources_enabled?: Json | null
          support_name?: string | null
          training_prompt?: string | null
          updated_at?: string | null
          welcome_message?: string | null
        }
        Update: {
          allow_anonymous?: boolean | null
          auto_create_customer?: boolean | null
          business_info?: Json | null
          fallback_message?: string | null
          id?: string
          is_active?: boolean | null
          require_contact?: boolean | null
          show_store_contacts?: boolean | null
          sources_enabled?: Json | null
          support_name?: string | null
          training_prompt?: string | null
          updated_at?: string | null
          welcome_message?: string | null
        }
        Relationships: []
      }
      chatbot_messages: {
        Row: {
          answer_payload: Json | null
          created_at: string | null
          customer_id: string | null
          id: string
          message: string
          sender: string
          session_id: string | null
        }
        Insert: {
          answer_payload?: Json | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          message: string
          sender: string
          session_id?: string | null
        }
        Update: {
          answer_payload?: Json | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          message?: string
          sender?: string
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatbot_messages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "chat_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chatbot_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chatbot_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbot_sessions: {
        Row: {
          admin_notes: string | null
          assigned_to: string | null
          auth_user_id: string | null
          created_at: string | null
          customer_id: string | null
          id: string
          intent: string | null
          last_answer: string | null
          last_question: string | null
          metadata: Json | null
          priority: string
          source_url: string | null
          status: string
          store_id: string | null
          tracking_code: string | null
          updated_at: string | null
        }
        Insert: {
          admin_notes?: string | null
          assigned_to?: string | null
          auth_user_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          intent?: string | null
          last_answer?: string | null
          last_question?: string | null
          metadata?: Json | null
          priority?: string
          source_url?: string | null
          status?: string
          store_id?: string | null
          tracking_code?: string | null
          updated_at?: string | null
        }
        Update: {
          admin_notes?: string | null
          assigned_to?: string | null
          auth_user_id?: string | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          intent?: string | null
          last_answer?: string | null
          last_question?: string | null
          metadata?: Json | null
          priority?: string
          source_url?: string | null
          status?: string
          store_id?: string | null
          tracking_code?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatbot_sessions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "chat_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chatbot_sessions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      chatbot_training_items: {
        Row: {
          answer: string
          category: string | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          keywords: string[] | null
          priority: number | null
          question: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          answer: string
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          priority?: number | null
          question: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          priority?: number | null
          question?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      click_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          product_id: string | null
          source_page: string | null
          store_id: string | null
          user_ip: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          product_id?: string | null
          source_page?: string | null
          store_id?: string | null
          user_ip?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          product_id?: string | null
          source_page?: string | null
          store_id?: string | null
          user_ip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "click_events_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "click_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          article_id: string
          content: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          article_id: string
          content: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          article_id?: string
          content?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      comparisons: {
        Row: {
          category: string
          created_at: string
          id: string
          product1_id: string | null
          product2_id: string | null
          view_count: number | null
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          product1_id?: string | null
          product2_id?: string | null
          view_count?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          product1_id?: string | null
          product2_id?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "comparisons_product1_id_fkey"
            columns: ["product1_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comparisons_product2_id_fkey"
            columns: ["product2_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      console_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string | null
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          subject: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          subject?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          subject?: string | null
        }
        Relationships: []
      }
      content_pages: {
        Row: {
          category: string | null
          content: string | null
          created_at: string | null
          id: string
          is_published: boolean | null
          meta_description: string | null
          meta_title: string | null
          og_image: string | null
          order_index: number | null
          slug: string
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_published?: boolean | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          order_index?: number | null
          slug: string
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          is_published?: boolean | null
          meta_description?: string | null
          meta_title?: string | null
          og_image?: string | null
          order_index?: number | null
          slug?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      device_catalog: {
        Row: {
          base_price_npr: number | null
          brand: string
          canonical_slug: string | null
          color: string | null
          created_at: string
          id: string
          image_url: string | null
          last_verified_at: string | null
          model: string
          model_year: number | null
          ram: string | null
          release_year: number | null
          source_site: string | null
          source_url: string | null
          spec_keys: Json | null
          specifications: Json | null
          storage: string | null
          storage_options: Json | null
          updated_at: string
          variant: string | null
          verified: boolean
          view_count: number
        }
        Insert: {
          base_price_npr?: number | null
          brand: string
          canonical_slug?: string | null
          color?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          last_verified_at?: string | null
          model: string
          model_year?: number | null
          ram?: string | null
          release_year?: number | null
          source_site?: string | null
          source_url?: string | null
          spec_keys?: Json | null
          specifications?: Json | null
          storage?: string | null
          storage_options?: Json | null
          updated_at?: string
          variant?: string | null
          verified?: boolean
          view_count?: number
        }
        Update: {
          base_price_npr?: number | null
          brand?: string
          canonical_slug?: string | null
          color?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          last_verified_at?: string | null
          model?: string
          model_year?: number | null
          ram?: string | null
          release_year?: number | null
          source_site?: string | null
          source_url?: string | null
          spec_keys?: Json | null
          specifications?: Json | null
          storage?: string | null
          storage_options?: Json | null
          updated_at?: string
          variant?: string | null
          verified?: boolean
          view_count?: number
        }
        Relationships: []
      }
      device_models: {
        Row: {
          brand_id: string | null
          category: string
          click_count: number | null
          created_at: string | null
          id: string
          launch_year: number | null
          name: string
          popularity_score: number | null
          search_count: number | null
          slug: string
          source_site: string | null
          source_url: string | null
          status: string | null
          updated_at: string | null
          verified: boolean | null
          verified_at: string | null
        }
        Insert: {
          brand_id?: string | null
          category: string
          click_count?: number | null
          created_at?: string | null
          id?: string
          launch_year?: number | null
          name: string
          popularity_score?: number | null
          search_count?: number | null
          slug: string
          source_site?: string | null
          source_url?: string | null
          status?: string | null
          updated_at?: string | null
          verified?: boolean | null
          verified_at?: string | null
        }
        Update: {
          brand_id?: string | null
          category?: string
          click_count?: number | null
          created_at?: string | null
          id?: string
          launch_year?: number | null
          name?: string
          popularity_score?: number | null
          search_count?: number | null
          slug?: string
          source_site?: string | null
          source_url?: string | null
          status?: string | null
          updated_at?: string | null
          verified?: boolean | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_models_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_models_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["brand_id"]
          },
        ]
      }
      device_search_events: {
        Row: {
          created_at: string
          device_type: string | null
          id: string
          query: string | null
          results_count: number | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          device_type?: string | null
          id?: string
          query?: string | null
          results_count?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          id?: string
          query?: string | null
          results_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      device_variants: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          model_id: string | null
          ram: string | null
          region: string | null
          sku: string | null
          status: string | null
          storage: string | null
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          ram?: string | null
          region?: string | null
          sku?: string | null
          status?: string | null
          storage?: string | null
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          ram?: string | null
          region?: string | null
          sku?: string | null
          status?: string | null
          storage?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_variants_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      device_verifications: {
        Row: {
          brand: string | null
          created_at: string | null
          id: string
          imei: string | null
          model: string | null
          result: Json | null
          status: string | null
          store_id: string | null
          submitted_by: string | null
          updated_at: string | null
          verified_by: string | null
        }
        Insert: {
          brand?: string | null
          created_at?: string | null
          id?: string
          imei?: string | null
          model?: string | null
          result?: Json | null
          status?: string | null
          store_id?: string | null
          submitted_by?: string | null
          updated_at?: string | null
          verified_by?: string | null
        }
        Update: {
          brand?: string | null
          created_at?: string | null
          id?: string
          imei?: string | null
          model?: string | null
          result?: Json | null
          status?: string | null
          store_id?: string | null
          submitted_by?: string | null
          updated_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_verifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      emi_inquiries: {
        Row: {
          admin_note: string | null
          created_at: string
          customer_name: string
          down_payment: string | null
          email: string | null
          id: string
          message: string | null
          phone: string
          preferred_plan: string | null
          product_id: string | null
          product_interest: string | null
          status: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          customer_name: string
          down_payment?: string | null
          email?: string | null
          id?: string
          message?: string | null
          phone: string
          preferred_plan?: string | null
          product_id?: string | null
          product_interest?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          customer_name?: string
          down_payment?: string | null
          email?: string | null
          id?: string
          message?: string | null
          phone?: string
          preferred_plan?: string | null
          product_id?: string | null
          product_interest?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emi_inquiries_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emi_inquiries_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      emi_model_links: {
        Row: {
          created_at: string
          emi_plan_id: string
          id: string
          model_id: string
        }
        Insert: {
          created_at?: string
          emi_plan_id: string
          id?: string
          model_id: string
        }
        Update: {
          created_at?: string
          emi_plan_id?: string
          id?: string
          model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emi_model_links_emi_plan_id_fkey"
            columns: ["emi_plan_id"]
            isOneToOne: false
            referencedRelation: "emi_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emi_model_links_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "emi_model_links_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      emi_plans: {
        Row: {
          bank_name: string
          created_at: string | null
          duration_months: number
          id: string
          interest_rate: number | null
          processing_fee: number | null
          status: string | null
        }
        Insert: {
          bank_name: string
          created_at?: string | null
          duration_months: number
          id?: string
          interest_rate?: number | null
          processing_fee?: number | null
          status?: string | null
        }
        Update: {
          bank_name?: string
          created_at?: string | null
          duration_months?: number
          id?: string
          interest_rate?: number | null
          processing_fee?: number | null
          status?: string | null
        }
        Relationships: []
      }
      exchange_requests: {
        Row: {
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          id: string
          new_device: Json | null
          notes: string | null
          old_device: Json | null
          status: string | null
          store_id: string | null
          trade_in_value: number | null
        }
        Insert: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          new_device?: Json | null
          notes?: string | null
          old_device?: Json | null
          status?: string | null
          store_id?: string | null
          trade_in_value?: number | null
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          new_device?: Json | null
          notes?: string | null
          old_device?: Json | null
          status?: string | null
          store_id?: string | null
          trade_in_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exchange_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_values: {
        Row: {
          admin_note: string | null
          condition_grade: string
          created_at: string
          id: string
          max_value: number
          min_value: number
          model_id: string | null
          status: string | null
          updated_at: string
          variant_id: string | null
        }
        Insert: {
          admin_note?: string | null
          condition_grade: string
          created_at?: string
          id?: string
          max_value: number
          min_value: number
          model_id?: string | null
          status?: string | null
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          admin_note?: string | null
          condition_grade?: string
          created_at?: string
          id?: string
          max_value?: number
          min_value?: number
          model_id?: string | null
          status?: string | null
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exchange_values_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "exchange_values_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_values_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_scores: {
        Row: {
          battery_score: number | null
          camera_score: number | null
          created_at: string | null
          design_score: number | null
          display_score: number | null
          id: string
          model_id: string | null
          overall_score: number | null
          performance_score: number | null
          review_post_slug: string | null
          software_score: number | null
          updated_at: string | null
          value_score: number | null
          verdict: string | null
        }
        Insert: {
          battery_score?: number | null
          camera_score?: number | null
          created_at?: string | null
          design_score?: number | null
          display_score?: number | null
          id?: string
          model_id?: string | null
          overall_score?: number | null
          performance_score?: number | null
          review_post_slug?: string | null
          software_score?: number | null
          updated_at?: string | null
          value_score?: number | null
          verdict?: string | null
        }
        Update: {
          battery_score?: number | null
          camera_score?: number | null
          created_at?: string | null
          design_score?: number | null
          display_score?: number | null
          id?: string
          model_id?: string | null
          overall_score?: number | null
          performance_score?: number | null
          review_post_slug?: string | null
          software_score?: number | null
          updated_at?: string | null
          value_score?: number | null
          verdict?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expert_scores_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: true
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "expert_scores_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: true
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          author: string
          category: string
          content: string | null
          created_at: string
          excerpt: string | null
          featured: boolean | null
          guide_type: string
          id: string
          image: string | null
          published: boolean | null
          read_time: string | null
          slug: string
          source_site: string | null
          source_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author?: string
          category?: string
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean | null
          guide_type?: string
          id?: string
          image?: string | null
          published?: boolean | null
          read_time?: string | null
          slug: string
          source_site?: string | null
          source_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          content?: string | null
          created_at?: string
          excerpt?: string | null
          featured?: boolean | null
          guide_type?: string
          id?: string
          image?: string | null
          published?: boolean | null
          read_time?: string | null
          slug?: string
          source_site?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      home_offers: {
        Row: {
          badge: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean | null
          link_url: string | null
          sort_order: number | null
          subtitle: string | null
          title: string
        }
        Insert: {
          badge?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_url?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title: string
        }
        Update: {
          badge?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          link_url?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string
        }
        Relationships: []
      }
      homepage_settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          condition: string | null
          created_at: string
          id: string
          model_id: string | null
          price: number
          status: string | null
          stock_quantity: number | null
          store_id: string
          updated_at: string
          variant_id: string | null
          warranty: string | null
        }
        Insert: {
          condition?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
          price: number
          status?: string | null
          stock_quantity?: number | null
          store_id: string
          updated_at?: string
          variant_id?: string | null
          warranty?: string | null
        }
        Update: {
          condition?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
          price?: number
          status?: string | null
          stock_quantity?: number | null
          store_id?: string
          updated_at?: string
          variant_id?: string | null
          warranty?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "inventory_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      leads_quotes: {
        Row: {
          assigned_store: string | null
          condition: string | null
          created_at: string
          device_brand: string | null
          device_model: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          quote_amount: number | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          assigned_store?: string | null
          condition?: string | null
          created_at?: string
          device_brand?: string | null
          device_model?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          quote_amount?: number | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          assigned_store?: string | null
          condition?: string | null
          created_at?: string
          device_brand?: string | null
          device_model?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          quote_amount?: number | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_quotes_assigned_store_fkey"
            columns: ["assigned_store"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_inquiries: {
        Row: {
          created_at: string
          id: string
          inquirer_user_id: string | null
          listing_id: string
          message: string | null
          name: string
          phone: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          inquirer_user_id?: string | null
          listing_id: string
          message?: string | null
          name: string
          phone: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          inquirer_user_id?: string | null
          listing_id?: string
          message?: string | null
          name?: string
          phone?: string
          status?: string
        }
        Relationships: []
      }
      marketing_banners: {
        Row: {
          background_color: string | null
          button_text: string | null
          created_at: string | null
          ends_at: string | null
          id: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          placement: string | null
          sort_order: number | null
          starts_at: string | null
          subtitle: string | null
          text_color: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          background_color?: string | null
          button_text?: string | null
          created_at?: string | null
          ends_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          placement?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          text_color?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          background_color?: string | null
          button_text?: string | null
          created_at?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          placement?: string | null
          sort_order?: number | null
          starts_at?: string | null
          subtitle?: string | null
          text_color?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      marketplace_listings: {
        Row: {
          brand: string | null
          category: string | null
          condition: string | null
          created_at: string
          description: string | null
          id: string
          images: Json | null
          location: string | null
          model: string | null
          price: number
          seller_id: string | null
          status: string
          store_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string | null
          condition?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          location?: string | null
          model?: string | null
          price: number
          seller_id?: string | null
          status?: string
          store_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string | null
          condition?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: Json | null
          location?: string | null
          model?: string | null
          price?: number
          seller_id?: string | null
          status?: string
          store_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      model_emi: {
        Row: {
          created_at: string | null
          down_payment: number | null
          emi_plan_id: string | null
          id: string
          model_id: string | null
          monthly_amount: number
          variant_id: string | null
        }
        Insert: {
          created_at?: string | null
          down_payment?: number | null
          emi_plan_id?: string | null
          id?: string
          model_id?: string | null
          monthly_amount: number
          variant_id?: string | null
        }
        Update: {
          created_at?: string | null
          down_payment?: number | null
          emi_plan_id?: string | null
          id?: string
          model_id?: string | null
          monthly_amount?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "model_emi_emi_plan_id_fkey"
            columns: ["emi_plan_id"]
            isOneToOne: false
            referencedRelation: "emi_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_emi_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "model_emi_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_emi_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      model_images: {
        Row: {
          alt_text: string | null
          created_at: string | null
          id: string
          image_url: string
          is_featured: boolean | null
          model_id: string | null
          sort_order: number | null
        }
        Insert: {
          alt_text?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_featured?: boolean | null
          model_id?: string | null
          sort_order?: number | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string | null
          id?: string
          image_url?: string
          is_featured?: boolean | null
          model_id?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "model_images_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "model_images_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      model_user_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string
          model_id: string | null
          rating: number | null
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          rating?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          rating?: number | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "model_user_reviews_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "model_user_reviews_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_rate_limits: {
        Row: {
          attempt_count: number
          first_attempt_at: string
          id: string
          ip_address: string
          last_attempt_at: string
        }
        Insert: {
          attempt_count?: number
          first_attempt_at?: string
          id?: string
          ip_address: string
          last_attempt_at?: string
        }
        Update: {
          attempt_count?: number
          first_attempt_at?: string
          id?: string
          ip_address?: string
          last_attempt_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          subscribed_at: string
        }
        Insert: {
          email: string
          id?: string
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          subscribed_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          metadata: Json
          read_at: string | null
          role: string | null
          store_id: string | null
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          metadata?: Json
          read_at?: string | null
          role?: string | null
          store_id?: string | null
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          metadata?: Json
          read_at?: string | null
          role?: string | null
          store_id?: string | null
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          catalog_product_id: string | null
          created_at: string | null
          id: string
          inventory_released_at: string | null
          order_id: string | null
          price: number
          product_id: string | null
          product_name: string | null
          product_sku: string | null
          quantity: number
          source_type: string
          store_id: string | null
          store_inventory_id: string | null
          store_product_id: string | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          catalog_product_id?: string | null
          created_at?: string | null
          id?: string
          inventory_released_at?: string | null
          order_id?: string | null
          price: number
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity: number
          source_type?: string
          store_id?: string | null
          store_inventory_id?: string | null
          store_product_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          catalog_product_id?: string | null
          created_at?: string | null
          id?: string
          inventory_released_at?: string | null
          order_id?: string | null
          price?: number
          product_id?: string | null
          product_name?: string | null
          product_sku?: string | null
          quantity?: number
          source_type?: string
          store_id?: string | null
          store_inventory_id?: string | null
          store_product_id?: string | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_store_product_id_fkey"
            columns: ["store_product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          checkout_idempotency_key: string | null
          contact_info: Json | null
          created_at: string | null
          id: string
          inventory_released_at: string | null
          order_status: string | null
          payment_method: string | null
          payment_status: string | null
          shipping_address: Json | null
          status: string | null
          total_amount: number
          transaction_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          checkout_idempotency_key?: string | null
          contact_info?: Json | null
          created_at?: string | null
          id?: string
          inventory_released_at?: string | null
          order_status?: string | null
          payment_method?: string | null
          payment_status?: string | null
          shipping_address?: Json | null
          status?: string | null
          total_amount: number
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          checkout_idempotency_key?: string | null
          contact_info?: Json | null
          created_at?: string | null
          id?: string
          inventory_released_at?: string | null
          order_status?: string | null
          payment_method?: string | null
          payment_status?: string | null
          shipping_address?: Json | null
          status?: string | null
          total_amount?: number
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      packages: {
        Row: {
          active: boolean
          admin_limit: number
          branch_limit: number
          created_at: string | null
          id: string
          name: string
          price_monthly: number
          price_yearly: number
          product_limit: number
          promo_slot_limit: number | null
          slug: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean
          admin_limit?: number
          branch_limit?: number
          created_at?: string | null
          id?: string
          name: string
          price_monthly?: number
          price_yearly?: number
          product_limit?: number
          promo_slot_limit?: number | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean
          admin_limit?: number
          branch_limit?: number
          created_at?: string | null
          id?: string
          name?: string
          price_monthly?: number
          price_yearly?: number
          product_limit?: number
          promo_slot_limit?: number | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      payment_providers: {
        Row: {
          config: Json
          created_at: string
          display_order: number
          fee_percent: number | null
          gateway_url: string | null
          icon_url: string | null
          is_enabled: boolean
          is_ready: boolean
          merchant_code: string | null
          mode: string
          name: string
          provider_type: string
          region: string
          secret_key: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          display_order?: number
          fee_percent?: number | null
          gateway_url?: string | null
          icon_url?: string | null
          is_enabled?: boolean
          is_ready?: boolean
          merchant_code?: string | null
          mode?: string
          name: string
          provider_type?: string
          region?: string
          secret_key?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          display_order?: number
          fee_percent?: number | null
          gateway_url?: string | null
          icon_url?: string | null
          is_enabled?: boolean
          is_ready?: boolean
          merchant_code?: string | null
          mode?: string
          name?: string
          provider_type?: string
          region?: string
          secret_key?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      phone_models: {
        Row: {
          brand_id: string | null
          created_at: string
          id: string
          image: string | null
          is_featured: boolean | null
          is_top_rated: boolean | null
          is_upcoming: boolean | null
          launch_date_nepal: string | null
          market_status: string | null
          model_number: string | null
          name: string
          overview_content: string | null
          release_year: number | null
          search_keywords: string | null
          seo_description: string | null
          seo_title: string | null
          series_id: string | null
          slug: string
          status: string | null
          updated_at: string
          user_rating_avg: number | null
          user_rating_count: number | null
        }
        Insert: {
          brand_id?: string | null
          created_at?: string
          id?: string
          image?: string | null
          is_featured?: boolean | null
          is_top_rated?: boolean | null
          is_upcoming?: boolean | null
          launch_date_nepal?: string | null
          market_status?: string | null
          model_number?: string | null
          name: string
          overview_content?: string | null
          release_year?: number | null
          search_keywords?: string | null
          seo_description?: string | null
          seo_title?: string | null
          series_id?: string | null
          slug: string
          status?: string | null
          updated_at?: string
          user_rating_avg?: number | null
          user_rating_count?: number | null
        }
        Update: {
          brand_id?: string | null
          created_at?: string
          id?: string
          image?: string | null
          is_featured?: boolean | null
          is_top_rated?: boolean | null
          is_upcoming?: boolean | null
          launch_date_nepal?: string | null
          market_status?: string | null
          model_number?: string | null
          name?: string
          overview_content?: string | null
          release_year?: number | null
          search_keywords?: string | null
          seo_description?: string | null
          seo_title?: string | null
          series_id?: string | null
          slug?: string
          status?: string | null
          updated_at?: string
          user_rating_avg?: number | null
          user_rating_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "phone_models_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_models_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["brand_id"]
          },
          {
            foreignKeyName: "phone_models_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["series_id"]
          },
          {
            foreignKeyName: "phone_models_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "phone_series"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_series: {
        Row: {
          brand_id: string | null
          created_at: string
          description: string | null
          id: string
          image: string | null
          name: string
          slug: string
          status: string | null
          updated_at: string
        }
        Insert: {
          brand_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          name: string
          slug: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          brand_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image?: string | null
          name?: string
          slug?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "phone_series_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_series_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["brand_id"]
          },
        ]
      }
      phone_specs: {
        Row: {
          battery: string | null
          body: string | null
          camera: string | null
          charging: string | null
          cons: string[] | null
          created_at: string
          display: string | null
          expert_rating: number | null
          full_specs_json: Json | null
          highlights: Json | null
          id: string
          key_specs: Json | null
          model_id: string | null
          network: string | null
          os: string | null
          processor: string | null
          pros: string[] | null
          updated_at: string
          verdict: string | null
        }
        Insert: {
          battery?: string | null
          body?: string | null
          camera?: string | null
          charging?: string | null
          cons?: string[] | null
          created_at?: string
          display?: string | null
          expert_rating?: number | null
          full_specs_json?: Json | null
          highlights?: Json | null
          id?: string
          key_specs?: Json | null
          model_id?: string | null
          network?: string | null
          os?: string | null
          processor?: string | null
          pros?: string[] | null
          updated_at?: string
          verdict?: string | null
        }
        Update: {
          battery?: string | null
          body?: string | null
          camera?: string | null
          charging?: string | null
          cons?: string[] | null
          created_at?: string
          display?: string | null
          expert_rating?: number | null
          full_specs_json?: Json | null
          highlights?: Json | null
          id?: string
          key_specs?: Json | null
          model_id?: string | null
          network?: string | null
          os?: string | null
          processor?: string | null
          pros?: string[] | null
          updated_at?: string
          verdict?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phone_specs_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: true
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "phone_specs_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: true
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_variant_prices: {
        Row: {
          buy_url: string | null
          created_at: string | null
          currency: string | null
          emi_available: boolean | null
          id: string
          is_default: boolean | null
          model_id: string | null
          regular_price: number
          retailer_id: string | null
          sale_price: number | null
          sort_order: number | null
          stock_status: string | null
          updated_at: string | null
          variant_id: string | null
        }
        Insert: {
          buy_url?: string | null
          created_at?: string | null
          currency?: string | null
          emi_available?: boolean | null
          id?: string
          is_default?: boolean | null
          model_id?: string | null
          regular_price: number
          retailer_id?: string | null
          sale_price?: number | null
          sort_order?: number | null
          stock_status?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Update: {
          buy_url?: string | null
          created_at?: string | null
          currency?: string | null
          emi_available?: boolean | null
          id?: string
          is_default?: boolean | null
          model_id?: string | null
          regular_price?: number
          retailer_id?: string | null
          sale_price?: number | null
          sort_order?: number | null
          stock_status?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phone_variant_prices_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "phone_variant_prices_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_variant_prices_retailer_id_fkey"
            columns: ["retailer_id"]
            isOneToOne: false
            referencedRelation: "retailers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_variant_prices_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_variants: {
        Row: {
          color: string | null
          condition_type: string | null
          created_at: string
          id: string
          model_id: string | null
          ram: string | null
          region: string | null
          status: string | null
          storage: string | null
          updated_at: string
        }
        Insert: {
          color?: string | null
          condition_type?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
          ram?: string | null
          region?: string | null
          status?: string | null
          storage?: string | null
          updated_at?: string
        }
        Update: {
          color?: string | null
          condition_type?: string | null
          created_at?: string
          id?: string
          model_id?: string | null
          ram?: string | null
          region?: string | null
          status?: string | null
          storage?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "phone_variants_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "phone_variants_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          active: boolean | null
          created_at: string
          end_date: string | null
          id: string
          options: Json
          question: string
          total_votes: number | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string
          end_date?: string | null
          id?: string
          options?: Json
          question: string
          total_votes?: number | null
        }
        Update: {
          active?: boolean | null
          created_at?: string
          end_date?: string | null
          id?: string
          options?: Json
          question?: string
          total_votes?: number | null
        }
        Relationships: []
      }
      pre_bookings: {
        Row: {
          admin_note: string | null
          city: string | null
          color: string | null
          created_at: string
          customer_name: string
          delivery_option: string | null
          email: string | null
          id: string
          model: string
          notes: string | null
          payment_status: string | null
          phone: string
          status: string
          storage: string | null
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          city?: string | null
          color?: string | null
          created_at?: string
          customer_name: string
          delivery_option?: string | null
          email?: string | null
          id?: string
          model: string
          notes?: string | null
          payment_status?: string | null
          phone: string
          status?: string
          storage?: string | null
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          city?: string | null
          color?: string | null
          created_at?: string
          customer_name?: string
          delivery_option?: string | null
          email?: string | null
          id?: string
          model?: string
          notes?: string | null
          payment_status?: string | null
          phone?: string
          status?: string
          storage?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      price_audit_logs: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_price: number | null
          new_total: number | null
          old_price: number | null
          old_total: number | null
          pricing_id: string
          reason: string | null
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_price?: number | null
          new_total?: number | null
          old_price?: number | null
          old_total?: number | null
          pricing_id: string
          reason?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_price?: number | null
          new_total?: number | null
          old_price?: number | null
          old_total?: number | null
          pricing_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_audit_logs_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "repair_pricing"
            referencedColumns: ["id"]
          },
        ]
      }
      price_history: {
        Row: {
          change_reason: string | null
          changed_by: string | null
          created_at: string | null
          id: string
          model_id: string | null
          new_price: number
          old_price: number | null
          variant_id: string | null
        }
        Insert: {
          change_reason?: string | null
          changed_by?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          new_price: number
          old_price?: number | null
          variant_id?: string | null
        }
        Update: {
          change_reason?: string | null
          changed_by?: string | null
          created_at?: string | null
          id?: string
          model_id?: string | null
          new_price?: number
          old_price?: number | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "price_history_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "price_history_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "price_history_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          created_at: string
          id: string
          images: Json | null
          product_id: string
          rating: number
          review_text: string | null
          status: string
          title: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          images?: Json | null
          product_id: string
          rating: number
          review_text?: string | null
          status?: string
          title?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          images?: Json | null
          product_id?: string
          rating?: number
          review_text?: string | null
          status?: string
          title?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          brand: string | null
          brand_id: string | null
          category: string
          created_at: string
          description: string | null
          featured: boolean | null
          highlights: string[] | null
          id: string
          image: string | null
          images: string[] | null
          in_stock: boolean | null
          model_id: string | null
          name: string
          price: string
          price_value: number | null
          rating: number | null
          reviews_count: number | null
          series: string | null
          slug: string
          source_site: string | null
          source_url: string | null
          specs: Json | null
          store_id: string | null
          subtitle: string | null
          updated_at: string
          view_count: number | null
          video_url: string | null
        }
        Insert: {
          brand?: string | null
          brand_id?: string | null
          category: string
          created_at?: string
          description?: string | null
          featured?: boolean | null
          highlights?: string[] | null
          id?: string
          image?: string | null
          images?: string[] | null
          in_stock?: boolean | null
          model_id?: string | null
          name: string
          price: string
          price_value?: number | null
          rating?: number | null
          reviews_count?: number | null
          series?: string | null
          slug: string
          source_site?: string | null
          source_url?: string | null
          specs?: Json | null
          store_id?: string | null
          subtitle?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Update: {
          brand?: string | null
          brand_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          featured?: boolean | null
          highlights?: string[] | null
          id?: string
          image?: string | null
          images?: string[] | null
          in_stock?: boolean | null
          model_id?: string | null
          name?: string
          price?: string
          price_value?: number | null
          rating?: number | null
          reviews_count?: number | null
          series?: string | null
          slug?: string
          source_site?: string | null
          source_url?: string | null
          specs?: Json | null
          store_id?: string | null
          subtitle?: string | null
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["brand_id"]
          },
          {
            foreignKeyName: "products_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "products_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_history: {
        Row: {
          action: string
          created_at: string
          id: string
          points_awarded: number | null
          referred_user_id: string | null
          referrer_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          points_awarded?: number | null
          referred_user_id?: string | null
          referrer_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          points_awarded?: number | null
          referred_user_id?: string | null
          referrer_id?: string
        }
        Relationships: []
      }
      referral_invites: {
        Row: {
          created_at: string
          id: string
          invite_code: string
          invitee_email: string | null
          invitee_id: string | null
          referrer_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          invite_code: string
          invitee_email?: string | null
          invitee_id?: string | null
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          invite_code?: string
          invitee_email?: string | null
          invitee_id?: string | null
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      repair_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          image: string | null
          name: string
          parent_id: string | null
          slug: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          image?: string | null
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          image?: string | null
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "repair_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_devices: {
        Row: {
          brand: string
          category_id: string | null
          created_at: string | null
          id: string
          image: string | null
          is_popular: boolean | null
          model_number: string | null
          name: string
          slug: string
          sort_order: number | null
          specifications: Json | null
          summary: string | null
        }
        Insert: {
          brand: string
          category_id?: string | null
          created_at?: string | null
          id?: string
          image?: string | null
          is_popular?: boolean | null
          model_number?: string | null
          name: string
          slug: string
          sort_order?: number | null
          specifications?: Json | null
          summary?: string | null
        }
        Update: {
          brand?: string
          category_id?: string | null
          created_at?: string | null
          id?: string
          image?: string | null
          is_popular?: boolean | null
          model_number?: string | null
          name?: string
          slug?: string
          sort_order?: number | null
          specifications?: Json | null
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_devices_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "repair_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_diagnostics: {
        Row: {
          created_at: string
          device_model: string | null
          diagnosis: string | null
          estimated_cost: number | null
          estimated_time: string | null
          id: string
          recommended_service: string | null
          repair_request_id: string | null
          symptom: string
        }
        Insert: {
          created_at?: string
          device_model?: string | null
          diagnosis?: string | null
          estimated_cost?: number | null
          estimated_time?: string | null
          id?: string
          recommended_service?: string | null
          repair_request_id?: string | null
          symptom: string
        }
        Update: {
          created_at?: string
          device_model?: string | null
          diagnosis?: string | null
          estimated_cost?: number | null
          estimated_time?: string | null
          id?: string
          recommended_service?: string | null
          repair_request_id?: string | null
          symptom?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_diagnostics_repair_request_id_fkey"
            columns: ["repair_request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_guide_parts: {
        Row: {
          guide_id: string
          part_id: string
        }
        Insert: {
          guide_id: string
          part_id: string
        }
        Update: {
          guide_id?: string
          part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_guide_parts_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "repair_guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_guide_parts_part_id_fkey"
            columns: ["part_id"]
            isOneToOne: false
            referencedRelation: "repair_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_guide_tools: {
        Row: {
          guide_id: string
          tool_id: string
        }
        Insert: {
          guide_id: string
          tool_id: string
        }
        Update: {
          guide_id?: string
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_guide_tools_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "repair_guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_guide_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "repair_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_guides: {
        Row: {
          author: string | null
          created_at: string | null
          device_id: string
          difficulty: string
          guide_type: string
          id: string
          image: string | null
          published: boolean | null
          slug: string
          summary: string | null
          time_estimate: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          author?: string | null
          created_at?: string | null
          device_id: string
          difficulty?: string
          guide_type?: string
          id?: string
          image?: string | null
          published?: boolean | null
          slug: string
          summary?: string | null
          time_estimate?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          author?: string | null
          created_at?: string | null
          device_id?: string
          difficulty?: string
          guide_type?: string
          id?: string
          image?: string | null
          published?: boolean | null
          slug?: string
          summary?: string | null
          time_estimate?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_guides_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "repair_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_parts: {
        Row: {
          estimated_price: number | null
          id: string
          image: string | null
          name: string
          url: string | null
        }
        Insert: {
          estimated_price?: number | null
          id?: string
          image?: string | null
          name: string
          url?: string | null
        }
        Update: {
          estimated_price?: number | null
          id?: string
          image?: string | null
          name?: string
          url?: string | null
        }
        Relationships: []
      }
      repair_pricing: {
        Row: {
          base_price: number
          created_at: string
          device_id: string
          id: string
          is_active: boolean
          quality: string
          service_key: string
          total_cache: number | null
          updated_at: string
        }
        Insert: {
          base_price: number
          created_at?: string
          device_id: string
          id?: string
          is_active?: boolean
          quality: string
          service_key: string
          total_cache?: number | null
          updated_at?: string
        }
        Update: {
          base_price?: number
          created_at?: string
          device_id?: string
          id?: string
          is_active?: boolean
          quality?: string
          service_key?: string
          total_cache?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_pricing_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "repair_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_requests: {
        Row: {
          assigned_store_id: string | null
          completed_at: string | null
          created_at: string | null
          description: string | null
          device_brand: string
          device_id: string | null
          device_model: string
          email: string | null
          estimated_cost: number | null
          final_cost: number | null
          guide_id: string | null
          id: string
          images: Json | null
          issue_type: string
          name: string
          part_quality: string | null
          phone: string
          preferred_date: string | null
          public_tracking_token: string
          quoted_at: string | null
          repair_pricing_id: string | null
          status: string | null
          tracking_id: string | null
          updated_at: string | null
          user_id: string | null
          warranty_days: number | null
        }
        Insert: {
          assigned_store_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          device_brand: string
          device_id?: string | null
          device_model: string
          email?: string | null
          estimated_cost?: number | null
          final_cost?: number | null
          guide_id?: string | null
          id?: string
          images?: Json | null
          issue_type: string
          name: string
          part_quality?: string | null
          phone: string
          preferred_date?: string | null
          public_tracking_token?: string
          quoted_at?: string | null
          repair_pricing_id?: string | null
          status?: string | null
          tracking_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          warranty_days?: number | null
        }
        Update: {
          assigned_store_id?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string | null
          device_brand?: string
          device_id?: string | null
          device_model?: string
          email?: string | null
          estimated_cost?: number | null
          final_cost?: number | null
          guide_id?: string | null
          id?: string
          images?: Json | null
          issue_type?: string
          name?: string
          part_quality?: string | null
          phone?: string
          preferred_date?: string | null
          public_tracking_token?: string
          quoted_at?: string | null
          repair_pricing_id?: string | null
          status?: string | null
          tracking_id?: string | null
          updated_at?: string | null
          user_id?: string | null
          warranty_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_requests_assigned_store_id_fkey"
            columns: ["assigned_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_requests_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "repair_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_requests_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "repair_guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_requests_repair_pricing_id_fkey"
            columns: ["repair_pricing_id"]
            isOneToOne: false
            referencedRelation: "repair_pricing"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_services: {
        Row: {
          created_at: string
          id: string
          model_id: string | null
          part_name: string | null
          price: number | null
          repair_type: string
          status: string | null
          time_required: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          model_id?: string | null
          part_name?: string | null
          price?: number | null
          repair_type: string
          status?: string | null
          time_required?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          model_id?: string | null
          part_name?: string | null
          price?: number | null
          repair_type?: string
          status?: string | null
          time_required?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_services_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "repair_services_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          from_status: string | null
          id: string
          metadata: Json
          note: string | null
          repair_request_id: string
          to_status: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          from_status?: string | null
          id?: string
          metadata?: Json
          note?: string | null
          repair_request_id: string
          to_status: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          from_status?: string | null
          id?: string
          metadata?: Json
          note?: string | null
          repair_request_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_status_history_repair_request_id_fkey"
            columns: ["repair_request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_steps: {
        Row: {
          content: string
          guide_id: string
          id: string
          images: string[] | null
          step_number: number
          title: string | null
          video_url: string | null
        }
        Insert: {
          content: string
          guide_id: string
          id?: string
          images?: string[] | null
          step_number: number
          title?: string | null
          video_url?: string | null
        }
        Update: {
          content?: string
          guide_id?: string
          id?: string
          images?: string[] | null
          step_number?: number
          title?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_steps_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "repair_guides"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_tools: {
        Row: {
          id: string
          image: string | null
          name: string
          url: string | null
        }
        Insert: {
          id?: string
          image?: string | null
          name: string
          url?: string | null
        }
        Update: {
          id?: string
          image?: string | null
          name?: string
          url?: string | null
        }
        Relationships: []
      }
      retailers: {
        Row: {
          created_at: string | null
          id: string
          is_affiliate: boolean | null
          logo: string | null
          name: string
          status: string | null
          website: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_affiliate?: boolean | null
          logo?: string | null
          name: string
          status?: string | null
          website?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_affiliate?: boolean | null
          logo?: string | null
          name?: string
          status?: string | null
          website?: string | null
        }
        Relationships: []
      }
      search_aliases: {
        Row: {
          alias_text: string
          created_at: string
          id: string
          model_id: string | null
          normalized_text: string
        }
        Insert: {
          alias_text: string
          created_at?: string
          id?: string
          model_id?: string | null
          normalized_text: string
        }
        Update: {
          alias_text?: string
          created_at?: string
          id?: string
          model_id?: string | null
          normalized_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_aliases_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "search_aliases_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      search_logs: {
        Row: {
          created_at: string
          id: string
          keyword: string
          result_count: number | null
          user_ip: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          keyword: string
          result_count?: number | null
          user_ip?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          keyword?: string
          result_count?: number | null
          user_ip?: string | null
        }
        Relationships: []
      }
      sell_listings: {
        Row: {
          brand: string | null
          catalog_product_id: string | null
          category: string
          condition: string | null
          contact_info: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          featured: boolean | null
          id: string
          images: string[] | null
          is_featured: boolean | null
          listing_type: string | null
          location: string | null
          model: string | null
          model_id: string | null
          owner_user_id: string | null
          price: number
          status: string | null
          store_id: string | null
          title: string
          updated_at: string | null
          user_id: string
          verified: boolean | null
        }
        Insert: {
          brand?: string | null
          catalog_product_id?: string | null
          category: string
          condition?: string | null
          contact_info?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          images?: string[] | null
          is_featured?: boolean | null
          listing_type?: string | null
          location?: string | null
          model?: string | null
          model_id?: string | null
          owner_user_id?: string | null
          price: number
          status?: string | null
          store_id?: string | null
          title: string
          updated_at?: string | null
          user_id: string
          verified?: boolean | null
        }
        Update: {
          brand?: string | null
          catalog_product_id?: string | null
          category?: string
          condition?: string | null
          contact_info?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          images?: string[] | null
          is_featured?: boolean | null
          listing_type?: string | null
          location?: string | null
          model?: string | null
          model_id?: string | null
          owner_user_id?: string | null
          price?: number
          status?: string | null
          store_id?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
          verified?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "sell_listings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "sell_listings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sell_listings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sell_phone_leads: {
        Row: {
          age_months: number | null
          assigned_store_id: string | null
          brand: string
          condition: string | null
          created_at: string | null
          customer_email: string
          customer_name: string
          customer_phone: string
          defects: Json | null
          id: string
          imei: string | null
          inspection_details: Json | null
          model: string
          notes: string | null
          quoted_value: number | null
          source: string | null
          status: string | null
          storage: string | null
          submission_key: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          age_months?: number | null
          assigned_store_id?: string | null
          brand: string
          condition?: string | null
          created_at?: string | null
          customer_email: string
          customer_name: string
          customer_phone: string
          defects?: Json | null
          id?: string
          imei?: string | null
          inspection_details?: Json | null
          model: string
          notes?: string | null
          quoted_value?: number | null
          source?: string | null
          status?: string | null
          storage?: string | null
          submission_key?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          age_months?: number | null
          assigned_store_id?: string | null
          brand?: string
          condition?: string | null
          created_at?: string | null
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          defects?: Json | null
          id?: string
          imei?: string | null
          inspection_details?: Json | null
          model?: string
          notes?: string | null
          quoted_value?: number | null
          source?: string | null
          status?: string | null
          storage?: string | null
          submission_key?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sell_phone_leads_assigned_store_id_fkey"
            columns: ["assigned_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_pages: {
        Row: {
          canonical_url: string | null
          created_at: string
          description: string
          id: string
          is_active: boolean
          keywords: string[] | null
          noindex: boolean
          og_image: string | null
          path: string
          route_key: string
          structured_data: Json | null
          title: string
          updated_at: string
        }
        Insert: {
          canonical_url?: string | null
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          keywords?: string[] | null
          noindex?: boolean
          og_image?: string | null
          path: string
          route_key: string
          structured_data?: Json | null
          title: string
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          keywords?: string[] | null
          noindex?: boolean
          og_image?: string | null
          path?: string
          route_key?: string
          structured_data?: Json | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_performance_summary: {
        Row: {
          avg_response_hours: number | null
          customer_rating: number | null
          id: string
          period_end: string
          period_start: string
          staff_user_id: string | null
          tasks_assigned: number | null
          tasks_completed: number | null
          updated_at: string
        }
        Insert: {
          avg_response_hours?: number | null
          customer_rating?: number | null
          id?: string
          period_end?: string
          period_start?: string
          staff_user_id?: string | null
          tasks_assigned?: number | null
          tasks_completed?: number | null
          updated_at?: string
        }
        Update: {
          avg_response_hours?: number | null
          customer_rating?: number | null
          id?: string
          period_end?: string
          period_start?: string
          staff_user_id?: string | null
          tasks_assigned?: number | null
          tasks_completed?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      staff_permissions: {
        Row: {
          can_approve: boolean | null
          can_assign: boolean | null
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_export: boolean | null
          can_view: boolean | null
          created_at: string | null
          granted_by: string | null
          id: string
          module_key: string
          staff_user_id: string | null
          updated_at: string | null
        }
        Insert: {
          can_approve?: boolean | null
          can_assign?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string
          module_key: string
          staff_user_id?: string | null
          updated_at?: string | null
        }
        Update: {
          can_approve?: boolean | null
          can_assign?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string
          module_key?: string
          staff_user_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      store_accessories: {
        Row: {
          brand: string | null
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          images: Json
          is_default_inventory: boolean
          price: number | null
          slug: string | null
          status: string
          stock_quantity: number
          store_id: string
          title: string
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          images?: Json
          is_default_inventory?: boolean
          price?: number | null
          slug?: string | null
          status?: string
          stock_quantity?: number
          store_id: string
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          images?: Json
          is_default_inventory?: boolean
          price?: number | null
          slug?: string | null
          status?: string
          stock_quantity?: number
          store_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_accessories_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_admins: {
        Row: {
          created_at: string | null
          permissions: string[] | null
          role: string
          status: string
          store_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          permissions?: string[] | null
          role?: string
          status?: string
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          permissions?: string[] | null
          role?: string
          status?: string
          store_id?: string
          user_id?: string
        }
        Relationships: []
      }
      store_applications: {
        Row: {
          billing_cycle: string
          business_name: string | null
          business_type: string | null
          contact_name: string | null
          created_at: string
          description: string | null
          email: string
          id: string
          license_url: string | null
          linked_store_id: string | null
          location: string | null
          logo_url: string | null
          message: string | null
          notes: string | null
          owner_name: string | null
          phone: string
          requested_package_id: string | null
          requested_package_slug: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          shop_number: string | null
          status: string
          store_name: string | null
          updated_at: string
          user_id: string | null
          viber: string | null
          whatsapp: string | null
        }
        Insert: {
          billing_cycle?: string
          business_name?: string | null
          business_type?: string | null
          contact_name?: string | null
          created_at?: string
          description?: string | null
          email?: string
          id?: string
          license_url?: string | null
          linked_store_id?: string | null
          location?: string | null
          logo_url?: string | null
          message?: string | null
          notes?: string | null
          owner_name?: string | null
          phone?: string
          requested_package_id?: string | null
          requested_package_slug?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_number?: string | null
          status?: string
          store_name?: string | null
          updated_at?: string
          user_id?: string | null
          viber?: string | null
          whatsapp?: string | null
        }
        Update: {
          billing_cycle?: string
          business_name?: string | null
          business_type?: string | null
          contact_name?: string | null
          created_at?: string
          description?: string | null
          email?: string
          id?: string
          license_url?: string | null
          linked_store_id?: string | null
          location?: string | null
          logo_url?: string | null
          message?: string | null
          notes?: string | null
          owner_name?: string | null
          phone?: string
          requested_package_id?: string | null
          requested_package_slug?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_number?: string | null
          status?: string
          store_name?: string | null
          updated_at?: string
          user_id?: string | null
          viber?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_applications_linked_store_id_fkey"
            columns: ["linked_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_applications_requested_package_id_fkey"
            columns: ["requested_package_id"]
            isOneToOne: false
            referencedRelation: "store_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      store_commissions: {
        Row: {
          commission_amount: number
          commission_percent: number
          created_at: string
          gross_amount: number
          id: string
          order_id: string
          status: string
          store_earning: number
          store_id: string
          updated_at: string
        }
        Insert: {
          commission_amount: number
          commission_percent: number
          created_at?: string
          gross_amount: number
          id?: string
          order_id: string
          status?: string
          store_earning: number
          store_id: string
          updated_at?: string
        }
        Update: {
          commission_amount?: number
          commission_percent?: number
          created_at?: string
          gross_amount?: number
          id?: string
          order_id?: string
          status?: string
          store_earning?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_commissions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_credit_balances: {
        Row: {
          balance: number
          id: string
          store_id: string
          updated_at: string
        }
        Insert: {
          balance?: number
          id?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          balance?: number
          id?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_credit_balances_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_credit_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string | null
          store_id: string
          type: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason?: string | null
          store_id: string
          type: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string | null
          store_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_credit_transactions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_leads: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          lead_type: string | null
          message: string | null
          source_page: string | null
          status: string | null
          store_id: string | null
        }
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          lead_type?: string | null
          message?: string | null
          source_page?: string | null
          status?: string | null
          store_id?: string | null
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          lead_type?: string | null
          message?: string | null
          source_page?: string | null
          status?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_leads_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      social_media_post_logs: {
        Row: {
          attempt_number: number
          created_at: string
          duration_ms: number | null
          error_message: string | null
          id: string
          post_id: string
          provider: string
          request_payload: Json | null
          response_payload: Json | null
          status: string
        }
        Insert: {
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          post_id: string
          provider: string
          request_payload?: Json | null
          response_payload?: Json | null
          status: string
        }
        Update: {
          attempt_number?: number
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          post_id?: string
          provider?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_media_post_logs_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_media_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_media_posts: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          error_message: string | null
          external_post_id: string | null
          id: string
          link_url: string | null
          media_urls: string[] | null
          metadata: Json | null
          posted_at: string | null
          provider: string
          scheduled_at: string
          status: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          external_post_id?: string | null
          id?: string
          link_url?: string | null
          media_urls?: string[] | null
          metadata?: Json | null
          posted_at?: string | null
          provider: string
          scheduled_at: string
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          external_post_id?: string | null
          id?: string
          link_url?: string | null
          media_urls?: string[] | null
          metadata?: Json | null
          posted_at?: string | null
          provider?: string
          scheduled_at?: string
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_media_posts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_media_posts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      social_media_templates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean | null
          name: string
          provider: string
          store_id: string | null
          template_content: string
          template_media_urls: string[] | null
          updated_at: string
          variables: Json | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          provider: string
          store_id?: string | null
          template_content: string
          template_media_urls?: string[] | null
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          provider?: string
          store_id?: string | null
          template_content?: string
          template_media_urls?: string[] | null
          updated_at?: string
          variables?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "social_media_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_media_templates_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_media: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          media_type: string
          sort_order: number | null
          store_id: string
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          media_type?: string
          sort_order?: number | null
          store_id: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          media_type?: string
          sort_order?: number | null
          store_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_media_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_fulfillments: {
        Row: {
          confirmed_at: string | null
          created_at: string
          delivered_at: string | null
          id: string
          notes: string | null
          order_id: string
          packed_at: string | null
          shipped_at: string | null
          status: string
          store_id: string
          tracking_reference: string | null
          updated_at: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          packed_at?: string | null
          shipped_at?: string | null
          status?: string
          store_id: string
          tracking_reference?: string | null
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          packed_at?: string | null
          shipped_at?: string | null
          status?: string
          store_id?: string
          tracking_reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_order_fulfillments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_order_fulfillments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_packages: {
        Row: {
          accessory_limit: number
          analytics_level: string
          billing_cycle: string
          created_at: string
          custom_seo_enabled: boolean
          exchange_enabled: boolean
          featured_enabled: boolean
          homepage_promotion_enabled: boolean
          id: string
          is_active: boolean | null
          is_popular: boolean | null
          name: string
          price: number
          product_limit: number
          repair_enabled: boolean
          slug: string | null
          sort_order: number | null
          staff_limit: number
          updated_at: string
          verified_badge_enabled: boolean
          yearly_price: number
        }
        Insert: {
          accessory_limit?: number
          analytics_level?: string
          billing_cycle?: string
          created_at?: string
          custom_seo_enabled?: boolean
          exchange_enabled?: boolean
          featured_enabled?: boolean
          homepage_promotion_enabled?: boolean
          id?: string
          is_active?: boolean | null
          is_popular?: boolean | null
          name: string
          price?: number
          product_limit?: number
          repair_enabled?: boolean
          slug?: string | null
          sort_order?: number | null
          staff_limit?: number
          updated_at?: string
          verified_badge_enabled?: boolean
          yearly_price?: number
        }
        Update: {
          accessory_limit?: number
          analytics_level?: string
          billing_cycle?: string
          created_at?: string
          custom_seo_enabled?: boolean
          exchange_enabled?: boolean
          featured_enabled?: boolean
          homepage_promotion_enabled?: boolean
          id?: string
          is_active?: boolean | null
          is_popular?: boolean | null
          name?: string
          price?: number
          product_limit?: number
          repair_enabled?: boolean
          slug?: string | null
          sort_order?: number | null
          staff_limit?: number
          updated_at?: string
          verified_badge_enabled?: boolean
          yearly_price?: number
        }
        Relationships: []
      }
      store_pages: {
        Row: {
          content: string | null
          created_at: string | null
          id: string
          is_published: boolean | null
          slug: string
          store_id: string
          title: string
          updated_at: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          id?: string
          is_published?: boolean | null
          slug: string
          store_id: string
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          id?: string
          is_published?: boolean | null
          slug?: string
          store_id?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_pages_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_payouts: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string
          paid_at: string | null
          payout_details: Json
          payout_method: string | null
          status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_id: string
          paid_at?: string | null
          payout_details?: Json
          payout_method?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string
          paid_at?: string | null
          payout_details?: Json
          payout_method?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_payouts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_payouts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          attributes: Json | null
          brand: string | null
          brand_id: string | null
          catalog_product_id: string | null
          color: string | null
          condition: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          discount_price: number | null
          id: string
          images: Json
          is_default_inventory: boolean
          model: string | null
          model_id: string | null
          price: number | null
          price_mrp: number | null
          price_sale: number | null
          product_type: string
          slug: string | null
          status: string
          stock: number | null
          stock_quantity: number
          storage: string | null
          store_id: string
          title: string
          updated_at: string | null
          variant: Json | null
        }
        Insert: {
          attributes?: Json | null
          brand?: string | null
          brand_id?: string | null
          catalog_product_id?: string | null
          color?: string | null
          condition?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          discount_price?: number | null
          id?: string
          images?: Json
          is_default_inventory?: boolean
          model?: string | null
          model_id?: string | null
          price?: number | null
          price_mrp?: number | null
          price_sale?: number | null
          product_type?: string
          slug?: string | null
          status?: string
          stock?: number | null
          stock_quantity?: number
          storage?: string | null
          store_id: string
          title: string
          updated_at?: string | null
          variant?: Json | null
        }
        Update: {
          attributes?: Json | null
          brand?: string | null
          brand_id?: string | null
          catalog_product_id?: string | null
          color?: string | null
          condition?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          discount_price?: number | null
          id?: string
          images?: Json
          is_default_inventory?: boolean
          model?: string | null
          model_id?: string | null
          price?: number | null
          price_mrp?: number | null
          price_sale?: number | null
          product_type?: string
          slug?: string | null
          status?: string
          stock?: number | null
          stock_quantity?: number
          storage?: string | null
          store_id?: string
          title?: string
          updated_at?: string | null
          variant?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "store_products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_repair_requests: {
        Row: {
          created_at: string
          customer_name: string
          customer_phone: string
          device_brand: string | null
          device_model: string | null
          estimated_price: number | null
          id: string
          issue_description: string
          notes: string | null
          repair_status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_name: string
          customer_phone: string
          device_brand?: string | null
          device_model?: string | null
          estimated_price?: number | null
          id?: string
          issue_description: string
          notes?: string | null
          repair_status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_name?: string
          customer_phone?: string
          device_brand?: string | null
          device_model?: string | null
          estimated_price?: number | null
          id?: string
          issue_description?: string
          notes?: string | null
          repair_status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_repair_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_repair_services: {
        Row: {
          created_at: string
          description: string | null
          device_brand: string | null
          device_model: string | null
          device_type: string | null
          estimated_price: number | null
          estimated_time: string | null
          id: string
          is_default_service: boolean
          service_name: string
          status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          device_brand?: string | null
          device_model?: string | null
          device_type?: string | null
          estimated_price?: number | null
          estimated_time?: string | null
          id?: string
          is_default_service?: boolean
          service_name: string
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          device_brand?: string | null
          device_model?: string | null
          device_type?: string | null
          estimated_price?: number | null
          estimated_time?: string | null
          id?: string
          is_default_service?: boolean
          service_name?: string
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_repair_services_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_name: string | null
          id: string
          rating: number
          review_text: string | null
          status: string
          store_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          rating: number
          review_text?: string | null
          status?: string
          store_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          rating?: number
          review_text?: string | null
          status?: string
          store_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_staff: {
        Row: {
          created_at: string | null
          created_by: string | null
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          position: string | null
          status: string | null
          store_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          position?: string | null
          status?: string | null
          store_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          position?: string | null
          status?: string | null
          store_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_staff_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_subscriptions: {
        Row: {
          auto_renew: boolean | null
          billing_cycle: string
          created_at: string
          end_date: string
          id: string
          is_enabled: boolean
          package_id: string | null
          start_date: string
          status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          auto_renew?: boolean | null
          billing_cycle?: string
          created_at?: string
          end_date?: string
          id?: string
          is_enabled?: boolean
          package_id?: string | null
          start_date?: string
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          auto_renew?: boolean | null
          billing_cycle?: string
          created_at?: string
          end_date?: string
          id?: string
          is_enabled?: boolean
          package_id?: string | null
          start_date?: string
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_subscriptions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          banner_json: Json | null
          banner_url: string | null
          block: string | null
          complex_zone: string | null
          cover_image_url: string | null
          created_at: string | null
          custom_design_json: Json | null
          description: string | null
          email: string | null
          featured_product_ids: Json | null
          floor: string | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          is_published: boolean | null
          is_verified: boolean | null
          location: string
          logo_url: string | null
          map_url: string | null
          meta_keywords: string | null
          name: string
          opening_hours: Json | null
          opening_hours_text: string | null
          owner_id: string | null
          owner_user_id: string | null
          package_id: string | null
          package_slug: string | null
          payout_settings: Json | null
          phone: string | null
          public_status: string | null
          search_vector: unknown
          seo_description: string | null
          seo_slug: string | null
          seo_title: string | null
          services: string[] | null
          services_json: Json | null
          shop_no: string | null
          slug: string | null
          social_links_json: Json | null
          status: string | null
          subscription_end_date: string | null
          subscription_start_date: string | null
          subscription_status: string | null
          theme_color: string | null
          theme_slug: string | null
          updated_at: string | null
          website: string | null
          whatsapp: string | null
          reference_only: boolean | null
        }
        Insert: {
          banner_json?: Json | null
          banner_url?: string | null
          block?: string | null
          complex_zone?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          custom_design_json?: Json | null
          description?: string | null
          email?: string | null
          featured_product_ids?: Json | null
          floor?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          location: string
          logo_url?: string | null
          map_url?: string | null
          meta_keywords?: string | null
          name: string
          opening_hours?: Json | null
          opening_hours_text?: string | null
          owner_id?: string | null
          owner_user_id?: string | null
          package_id?: string | null
          package_slug?: string | null
          payout_settings?: Json | null
          phone?: string | null
          public_status?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_slug?: string | null
          seo_title?: string | null
          services?: string[] | null
          services_json?: Json | null
          shop_no?: string | null
          slug?: string | null
          social_links_json?: Json | null
          status?: string | null
          subscription_end_date?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          theme_color?: string | null
          theme_slug?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp?: string | null
          reference_only?: boolean | null
        }
        Update: {
          banner_json?: Json | null
          banner_url?: string | null
          block?: string | null
          complex_zone?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          custom_design_json?: Json | null
          description?: string | null
          email?: string | null
          featured_product_ids?: Json | null
          floor?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_published?: boolean | null
          is_verified?: boolean | null
          location?: string
          logo_url?: string | null
          map_url?: string | null
          meta_keywords?: string | null
          name?: string
          opening_hours?: Json | null
          opening_hours_text?: string | null
          owner_id?: string | null
          owner_user_id?: string | null
          package_id?: string | null
          package_slug?: string | null
          payout_settings?: Json | null
          phone?: string | null
          public_status?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_slug?: string | null
          seo_title?: string | null
          services?: string[] | null
          services_json?: Json | null
          shop_no?: string | null
          slug?: string | null
          social_links_json?: Json | null
          status?: string | null
          subscription_end_date?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          theme_color?: string | null
          theme_slug?: string | null
          updated_at?: string | null
          website?: string | null
          whatsapp?: string | null
          reference_only?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "stores_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "store_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount: number
          billing_cycle: string
          created_at: string
          id: string
          invoice_no: string | null
          metadata: Json
          package_id: string | null
          paid_at: string | null
          payment_method: string | null
          provider: string | null
          provider_transaction_id: string | null
          status: string
          store_id: string
          subscription_id: string | null
          transaction_id: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          amount: number
          billing_cycle?: string
          created_at?: string
          id?: string
          invoice_no?: string | null
          metadata?: Json
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          provider?: string | null
          provider_transaction_id?: string | null
          status?: string
          store_id: string
          subscription_id?: string | null
          transaction_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          billing_cycle?: string
          created_at?: string
          id?: string
          invoice_no?: string | null
          metadata?: Json
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          provider?: string | null
          provider_transaction_id?: string | null
          status?: string
          store_id?: string
          subscription_id?: string | null
          transaction_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "store_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "store_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      unlock_catalog: {
        Row: {
          brand: string
          created_at: string | null
          id: string
          is_premium: boolean | null
          model: string
          release_year: number | null
          supported_features: string[] | null
          updated_at: string | null
          variant: string | null
        }
        Insert: {
          brand: string
          created_at?: string | null
          id?: string
          is_premium?: boolean | null
          model: string
          release_year?: number | null
          supported_features?: string[] | null
          updated_at?: string | null
          variant?: string | null
        }
        Update: {
          brand?: string
          created_at?: string | null
          id?: string
          is_premium?: boolean | null
          model?: string
          release_year?: number | null
          supported_features?: string[] | null
          updated_at?: string | null
          variant?: string | null
        }
        Relationships: []
      }
      unlock_requests: {
        Row: {
          assigned_store_id: string | null
          brand: string
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          id: string
          imei: string | null
          model: string
          network: string | null
          notes: string | null
          payment_method: string | null
          payment_status: string | null
          quoted_price_npr: number | null
          serial_number: string | null
          service_type: string
          status: string
          updated_at: string
          urgency: string | null
          user_id: string | null
        }
        Insert: {
          assigned_store_id?: string | null
          brand?: string
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          imei?: string | null
          model?: string
          network?: string | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string | null
          quoted_price_npr?: number | null
          serial_number?: string | null
          service_type?: string
          status?: string
          updated_at?: string
          urgency?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_store_id?: string | null
          brand?: string
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          imei?: string | null
          model?: string
          network?: string | null
          notes?: string | null
          payment_method?: string | null
          payment_status?: string | null
          quoted_price_npr?: number | null
          serial_number?: string | null
          service_type?: string
          status?: string
          updated_at?: string
          urgency?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unlock_requests_assigned_store_id_fkey"
            columns: ["assigned_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      unlocking_services: {
        Row: {
          created_at: string
          id: string
          model_id: string | null
          price: number
          service_type: string
          status: string | null
          time_required: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          model_id?: string | null
          price: number
          service_type: string
          status?: string | null
          time_required?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          model_id?: string | null
          price?: number
          service_type?: string
          status?: string | null
          time_required?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unlocking_services_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "unlocking_services_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      used_phone_listings: {
        Row: {
          approved_price: number | null
          condition: string
          created_at: string
          expected_price: number
          id: string
          model_id: string | null
          seller_id: string
          status: string | null
          store_id: string | null
          updated_at: string
          variant_id: string | null
        }
        Insert: {
          approved_price?: number | null
          condition: string
          created_at?: string
          expected_price: number
          id?: string
          model_id?: string | null
          seller_id: string
          status?: string | null
          store_id?: string | null
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          approved_price?: number | null
          condition?: string
          created_at?: string
          expected_price?: number
          id?: string
          model_id?: string | null
          seller_id?: string
          status?: string | null
          store_id?: string | null
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "used_phone_listings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "mobile_catalog_view"
            referencedColumns: ["model_id"]
          },
          {
            foreignKeyName: "used_phone_listings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "phone_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "used_phone_listings_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "phone_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_addresses: {
        Row: {
          area: string | null
          city: string | null
          created_at: string
          full_name: string
          id: string
          is_default: boolean | null
          label: string
          phone: string
          street_address: string | null
          user_id: string
        }
        Insert: {
          area?: string | null
          city?: string | null
          created_at?: string
          full_name: string
          id?: string
          is_default?: boolean | null
          label?: string
          phone: string
          street_address?: string | null
          user_id: string
        }
        Update: {
          area?: string | null
          city?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_default?: boolean | null
          label?: string
          phone?: string
          street_address?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_devices: {
        Row: {
          brand: string | null
          created_at: string
          device_type: string | null
          id: string
          imei: string | null
          model: string | null
          nickname: string | null
          purchase_date: string | null
          user_id: string
        }
        Insert: {
          brand?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          imei?: string | null
          model?: string | null
          nickname?: string | null
          purchase_date?: string | null
          user_id: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          device_type?: string | null
          id?: string
          imei?: string | null
          model?: string | null
          nickname?: string | null
          purchase_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_points: {
        Row: {
          description: string | null
          earned_at: string
          id: string
          points: number
          source: string | null
          user_id: string
        }
        Insert: {
          description?: string | null
          earned_at?: string
          id?: string
          points?: number
          source?: string | null
          user_id: string
        }
        Update: {
          description?: string | null
          earned_at?: string
          id?: string
          points?: number
          source?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_rewards: {
        Row: {
          id: string
          lifetime_points: number | null
          points: number | null
          tier: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          id?: string
          lifetime_points?: number | null
          points?: number | null
          tier?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          lifetime_points?: number | null
          points?: number | null
          tier?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_risk_flags: {
        Row: {
          created_at: string
          flag_type: string
          flagged_by: string | null
          id: string
          notes: string | null
          resolved_at: string | null
          severity: string
          user_id: string
        }
        Insert: {
          created_at?: string
          flag_type: string
          flagged_by?: string | null
          id?: string
          notes?: string | null
          resolved_at?: string | null
          severity?: string
          user_id: string
        }
        Update: {
          created_at?: string
          flag_type?: string
          flagged_by?: string | null
          id?: string
          notes?: string | null
          resolved_at?: string | null
          severity?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_wallets: {
        Row: {
          balance: number
          currency: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          currency?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          currency?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      valuation_rules: {
        Row: {
          active: boolean | null
          age_depreciation: Json | null
          base_price: number
          catalog_product_id: string | null
          condition_factors: Json | null
          created_at: string | null
          defect_adjustments: Json | null
          demand_factor: number | null
          id: string
          storage_adjustments: Json | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          age_depreciation?: Json | null
          base_price: number
          catalog_product_id?: string | null
          condition_factors?: Json | null
          created_at?: string | null
          defect_adjustments?: Json | null
          demand_factor?: number | null
          id?: string
          storage_adjustments?: Json | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          age_depreciation?: Json | null
          base_price?: number
          catalog_product_id?: string | null
          condition_factors?: Json | null
          created_at?: string | null
          defect_adjustments?: Json | null
          demand_factor?: number | null
          id?: string
          storage_adjustments?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "valuation_rules_catalog_product_id_fkey"
            columns: ["catalog_product_id"]
            isOneToOne: true
            referencedRelation: "catalog_products"
            referencedColumns: ["id"]
          },
        ]
      }
      visitor_logs: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          id: string
          ip_address: string | null
          is_unique: boolean | null
          referrer: string | null
          region: string | null
          session_id: string | null
          url: string | null
          user_agent: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_unique?: boolean | null
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          url?: string | null
          user_agent?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_unique?: boolean | null
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          url?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          type: string
          user_id: string
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type: string
          user_id: string
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          user_id?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "user_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      mobile_catalog_view: {
        Row: {
          brand_id: string | null
          brand_logo: string | null
          brand_name: string | null
          brand_slug: string | null
          exchange_max_value: number | null
          is_featured: boolean | null
          is_top_rated: boolean | null
          is_upcoming: boolean | null
          launch_date_nepal: string | null
          market_status: string | null
          model_id: string | null
          model_image: string | null
          model_name: string | null
          model_number: string | null
          model_slug: string | null
          release_year: number | null
          repair_available: boolean | null
          seo_description: string | null
          seo_title: string | null
          series_id: string | null
          series_name: string | null
          series_slug: string | null
          specs_summary: Json | null
          status: string | null
          store_min_price: number | null
          unlocking_available: boolean | null
          user_rating_avg: number | null
          user_rating_count: number | null
        }
        Relationships: []
      }
      poll_results: {
        Row: {
          option_index: number | null
          poll_id: string | null
          vote_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      public_marketplace_items: {
        Row: {
          brand: string | null
          catalog_product_id: string | null
          category: string | null
          condition: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string | null
          images: Json | null
          location: string | null
          model: string | null
          price: number | null
          source_type: string | null
          status: string | null
          stock: number | null
          store_id: string | null
          store_is_featured: boolean | null
          store_is_verified: boolean | null
          store_logo_url: string | null
          store_name: string | null
          store_package_slug: string | null
          store_seo_slug: string | null
          store_slug: string | null
          tier_weight: number | null
          title: string | null
          updated_at: string | null
        }
        Relationships: []
      }
      staffadmin_permissions: {
        Row: {
          can_approve: boolean | null
          can_assign: boolean | null
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_export: boolean | null
          can_view: boolean | null
          created_at: string | null
          granted_by: string | null
          id: string | null
          module_key: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          can_approve?: boolean | null
          can_assign?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string | null
          module_key?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          can_approve?: boolean | null
          can_assign?: boolean | null
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string | null
          module_key?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_activity_history: {
        Row: {
          activity_id: string | null
          activity_type: string | null
          created_at: string | null
          description: string | null
          status: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      approve_store_application: {
        Args: { p_application_id: string }
        Returns: string
      }
      assign_store_admin_by_email: {
        Args: { p_email: string; p_store_id: string }
        Returns: undefined
      }
      bootstrap_admin: { Args: never; Returns: boolean }
      bootstrap_suadmin_by_email: { Args: { p_email: string }; Returns: Json }
      calculate_device_valuation: {
        Args: {
          p_age_months: number
          p_catalog_product_id: string
          p_condition: string
          p_defects: string[]
          p_storage: string
        }
        Returns: number
      }
      can_manage_seo: { Args: never; Returns: boolean }
      approve_listing: {
        Args: { p_approver_id: string | null; p_item_id: string; p_source_type: string }
        Returns: undefined
      }
      archive_listing: {
        Args: { p_archiver_id: string | null; p_item_id: string; p_source_type: string }
        Returns: undefined
      }
      check_feature_access: {
        Args: { p_feature: string; p_package_slug: string }
        Returns: boolean
      }
      publish_listing: {
        Args: { p_item_id: string; p_publisher_id: string | null; p_source_type: string }
        Returns: undefined
      }
      submit_for_approval: {
        Args: { p_item_id: string; p_source_type: string }
        Returns: undefined
      }
      suspend_listing: {
        Args: { p_item_id: string; p_reason: string; p_source_type: string; p_suspender_id: string | null }
        Returns: undefined
      }
      unpublish_listing: {
        Args: { p_item_id: string; p_source_type: string; p_unpublisher_id: string | null }
        Returns: undefined
      }
      validate_can_publish: {
        Args: { p_store_id: string }
        Returns: undefined
      }
      chatbot_answer: {
        Args: {
          p_customer?: Json
          p_question: string
          p_session_id?: string
          p_source_url?: string
        }
        Returns: Json
      }
      create_social_post_from_template: {
        Args: {
          p_created_by?: string | null
          p_scheduled_at: string
          p_store_id?: string | null
          p_template_id: string
          p_variables?: Json
        }
        Returns: string | null
      }
      chatbot_answer_private_core: {
        Args: {
          p_customer?: Json
          p_question: string
          p_session_id?: string
          p_source_url?: string
        }
        Returns: Json
      }
      claim_super_admin: { Args: never; Returns: undefined }
      create_order_atomic_v2: {
        Args: {
          p_contact_info: Json
          p_idempotency_key?: string
          p_items: Json
          p_notes?: string
          p_payment_method: string
          p_shipping_address: Json
        }
        Returns: Json
      }
      create_order_commissions: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      create_order_payouts: { Args: { p_order_id: string }; Returns: undefined }
      create_user_admin: {
        Args: {
          p_email: string
          p_full_name?: string
          p_password: string
          p_role: string
        }
        Returns: string
      }
      generate_repair_tracking_id: { Args: never; Returns: string }
      generate_seo_sitemap: {
        Args: never
        Returns: {
          changefreq: string
          lastmod: string
          loc: string
          priority: number
          source_type: string
        }[]
      }
      get_admin_users_list: {
        Args: never
        Returns: {
          avatar_url: string
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      get_admin_users_list_secure: {
        Args: never
        Returns: {
          avatar_url: string
          email: string
          full_name: string
          id: string
          role: string
        }[]
      }
      get_catalog_verification_stats: { Args: never; Returns: Json }
      get_chatbot_admin_overview: { Args: never; Returns: Json }
      get_current_top_role: { Args: never; Returns: string }
      get_model_ecosystem: { Args: { p_model_id: string }; Returns: Json }
      get_my_history: {
        Args: never
        Returns: {
          activity_id: string | null
          activity_type: string | null
          created_at: string | null
          description: string | null
          status: string | null
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "user_activity_history"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_payment_provider_for_checkout: {
        Args: { p_slug: string }
        Returns: {
          config: Json
          created_at: string
          display_order: number
          fee_percent: number | null
          gateway_url: string | null
          icon_url: string | null
          is_enabled: boolean
          is_ready: boolean
          merchant_code: string | null
          mode: string
          name: string
          provider_type: string
          region: string
          secret_key: string | null
          slug: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "payment_providers"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_poll_results: {
        Args: { p_poll_id: string }
        Returns: {
          option_index: number
          vote_count: number
        }[]
      }
      get_repair_tracking: {
        Args: { p_tracking_id: string }
        Returns: {
          assigned_store: Json
          created_at: string
          device_brand: string
          device_model: string
          estimated_cost: number
          final_cost: number
          issue_type: string
          repair_device: Json
          status: string
          tracking_id: string
          updated_at: string
          warranty_days: number
        }[]
      }
      get_store_role_for_store: {
        Args: { p_store_id: string }
        Returns: string
      }
      get_stores_directory: {
        Args: never
        Returns: {
          description: string
          email: string
          has_active_subscription: boolean
          id: string
          is_verified: boolean
          location: string
          logo_url: string
          map_url: string
          name: string
          owner_id: string
          phone: string
          services: string[]
          shop_no: string
          subscription_end_date: string
          subscription_tier: string
          subscription_tier_name: string
          tier_order: number
          website: string
        }[]
      }
      get_super_admin_stats: { Args: never; Returns: Json }
      get_top_visitor_countries: { Args: { p_limit?: number }; Returns: Json }
      get_user_points_stats: { Args: { p_user_id?: string }; Returns: Json }
      get_visitor_stats: { Args: { p_period?: string }; Returns: Json }
      grant_role_by_email: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      has_role:
        | {
            Args: {
              _role: Database["public"]["Enums"]["app_role"]
              _user_id: string
            }
            Returns: boolean
          }
        | {
            Args: { target_role: string; target_user_id: string }
            Returns: boolean
          }
      is_admin: { Args: never; Returns: boolean }
      is_repair_store_admin: { Args: { p_store_id: string }; Returns: boolean }
      is_staff_admin: { Args: never; Returns: boolean }
      is_super_admin: { Args: never; Returns: boolean }
      is_valid_repair_transition: {
        Args: { p_from: string; p_to: string }
        Returns: boolean
      }
      list_active_payment_providers: {
        Args: never
        Returns: {
          display_order: number
          fee_percent: number
          icon_url: string
          is_ready: boolean
          mode: string
          name: string
          provider_type: string
          region: string
          slug: string
        }[]
      }
      log_privileged_action: {
        Args: {
          p_action_key: string
          p_module_key: string
          p_new_data?: Json
          p_old_data?: Json
          p_store_id?: string
          p_target_id: string
          p_target_table: string
        }
        Returns: undefined
      }
      log_visitor: {
        Args: {
          p_city?: string
          p_country?: string
          p_ip_address: string
          p_referrer: string
          p_region?: string
          p_session_id?: string
          p_url: string
          p_user_agent: string
        }
        Returns: undefined
      }
      manage_user_role: {
        Args: { new_role: string; target_user_id: string }
        Returns: undefined
      }
      no_admin_exists: { Args: never; Returns: boolean }
      normalize_price_value: { Args: { p_price: string }; Returns: number }
      product_is_seo_eligible: {
        Args: { product: Database["public"]["Tables"]["products"]["Row"] }
        Returns: boolean
      }
      provision_store_default_commerce: {
        Args: { p_store_id: string }
        Returns: Json
      }
      record_marketplace_whatsapp_intent: {
        Args: {
          p_item_id: string
          p_item_price: number
          p_item_title: string
          p_source_page: string
          p_store_id: string
        }
        Returns: string
      }
      request_store_subscription_payment: {
        Args: {
          p_billing_cycle?: string
          p_package_slug: string
          p_payment_method?: string
          p_store_id: string
          p_transaction_reference?: string
        }
        Returns: {
          amount: number
          billing_cycle: string
          created_at: string
          id: string
          invoice_no: string | null
          metadata: Json
          package_id: string | null
          paid_at: string | null
          payment_method: string | null
          provider: string | null
          provider_transaction_id: string | null
          status: string
          store_id: string
          subscription_id: string | null
          transaction_id: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "subscription_payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_to_repair_quote: {
        Args: {
          p_approve?: boolean
          p_note?: string
          p_repair_id?: string
          p_tracking_id?: string
        }
        Returns: {
          assigned_store_id: string | null
          completed_at: string | null
          created_at: string | null
          description: string | null
          device_brand: string
          device_id: string | null
          device_model: string
          email: string | null
          estimated_cost: number | null
          final_cost: number | null
          guide_id: string | null
          id: string
          images: Json | null
          issue_type: string
          name: string
          part_quality: string | null
          phone: string
          preferred_date: string | null
          public_tracking_token: string
          quoted_at: string | null
          repair_pricing_id: string | null
          status: string | null
          tracking_id: string | null
          updated_at: string | null
          user_id: string | null
          warranty_days: number | null
        }
        SetofOptions: {
          from: "*"
          to: "repair_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      review_store_application: {
        Args: {
          p_application_id: string
          p_billing_cycle?: string
          p_package_slug?: string
          p_review_notes?: string
          p_status: string
        }
        Returns: Json
      }
      revoke_role_by_email: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      revoke_user_roles: {
        Args: { p_target_user_id: string }
        Returns: undefined
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      suadmin_get_payment_providers: {
        Args: never
        Returns: {
          config: Json
          created_at: string
          display_order: number
          fee_percent: number | null
          gateway_url: string | null
          icon_url: string | null
          is_enabled: boolean
          is_ready: boolean
          merchant_code: string | null
          mode: string
          name: string
          provider_type: string
          region: string
          secret_key: string | null
          slug: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "payment_providers"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      suadmin_set_payment_mode: {
        Args: { p_mode: string; p_slug: string }
        Returns: undefined
      }
      suadmin_toggle_payment_provider: {
        Args: { p_enabled: boolean; p_slug: string }
        Returns: undefined
      }
      suadmin_upsert_payment_provider: {
        Args: {
          p_config?: Json
          p_display_order?: number
          p_fee_percent?: number
          p_gateway_url?: string
          p_icon_url?: string
          p_is_enabled?: boolean
          p_is_ready?: boolean
          p_merchant_code?: string
          p_mode?: string
          p_name: string
          p_provider_type?: string
          p_region?: string
          p_secret_key?: string
          p_slug: string
        }
        Returns: undefined
      }
      submit_repair_request: {
        Args: {
          p_assigned_store_id?: string
          p_description?: string
          p_device_brand: string
          p_device_id?: string
          p_device_model: string
          p_email: string
          p_guide_id?: string
          p_images?: Json
          p_issue_type: string
          p_name: string
          p_part_quality?: string
          p_phone: string
          p_preferred_date?: string
          p_repair_pricing_id?: string
        }
        Returns: Json
      }
      submit_store_application: {
        Args: {
          p_billing_cycle?: string
          p_business_type?: string
          p_email: string
          p_license_url?: string
          p_location: string
          p_logo_url?: string
          p_message?: string
          p_owner_name: string
          p_phone: string
          p_requested_package_slug?: string
          p_shop_number?: string
          p_store_name: string
          p_viber?: string
          p_whatsapp?: string
        }
        Returns: string
      }
      transition_repair_status: {
        Args: { p_note?: string; p_repair_id: string; p_to_status: string }
        Returns: {
          assigned_store_id: string | null
          completed_at: string | null
          created_at: string | null
          description: string | null
          device_brand: string
          device_id: string | null
          device_model: string
          email: string | null
          estimated_cost: number | null
          final_cost: number | null
          guide_id: string | null
          id: string
          images: Json | null
          issue_type: string
          name: string
          part_quality: string | null
          phone: string
          preferred_date: string | null
          public_tracking_token: string
          quoted_at: string | null
          repair_pricing_id: string | null
          status: string | null
          tracking_id: string | null
          updated_at: string | null
          user_id: string | null
          warranty_days: number | null
        }
        SetofOptions: {
          from: "*"
          to: "repair_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_repair_admin_fields: {
        Args: {
          p_estimated_cost?: number
          p_final_cost?: number
          p_internal_notes?: string
          p_repair_id: string
          p_urgency?: string
        }
        Returns: undefined
      }
      update_sell_lead_status: {
        Args: { p_lead_id: string; p_notes?: string; p_status: string }
        Returns: undefined
      }
      update_store_payout_status: {
        Args: { p_paid_at?: string; p_payout_id: string; p_status: string }
        Returns: undefined
      }
      update_unlock_request_status: {
        Args: { p_notes?: string; p_request_id: string; p_status: string }
        Returns: undefined
      }
      verify_store_subscription_payment: {
        Args: { p_payment_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "suadmin"
        | "store_owner"
        | "public_user"
        | "staffadmin"
        | "storeadmin"
      article_category:
        | "mobile"
        | "laptop"
        | "tablet"
        | "audio"
        | "watch"
        | "gaming"
        | "news"
        | "review"
        | "comparison"
        | "guide"
        | "price"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "moderator",
        "user",
        "suadmin",
        "store_owner",
        "public_user",
        "staffadmin",
        "storeadmin",
      ],
      article_category: [
        "mobile",
        "laptop",
        "tablet",
        "audio",
        "watch",
        "gaming",
        "news",
        "review",
        "comparison",
        "guide",
        "price",
      ],
    },
  },
} as const
