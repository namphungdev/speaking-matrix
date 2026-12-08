using SpeakingMatrix.Domain.Interfaces.Services;
using SpeakingMatrix.Infra.Logging;
using SpeakingMatrix.Infra.Mapping;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Serilog;

namespace SpeakingMatrix.Infra.Extensions
{
    public static class InfraServiceRegistration
    {
        public static IServiceCollection AddInfraServices(this IServiceCollection services) { 

            Log.Logger = SerilogConfigurator.Configure();

            services.AddAutoMapper(typeof(EntityMappingProfile));
            services.AddSingleton<ILoggerService, SerilogLoggerService>();
            services.AddLogging(loggingBuilder =>
            {
                loggingBuilder.ClearProviders();
                loggingBuilder.AddSerilog(dispose: true);
            });

            return services;
        }
    }
}
