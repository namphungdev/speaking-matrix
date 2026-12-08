using AutoMapper;
using SpeakingMatrix.Domain.Entities;
using SpeakingMatrix.Infra.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SpeakingMatrix.Infra.Mapping
{
    public class EntityMappingProfile: Profile
    {
        public EntityMappingProfile() { 
            
            CreateMap<UserEntity, User>()
                .ReverseMap();
        }
    }
}
